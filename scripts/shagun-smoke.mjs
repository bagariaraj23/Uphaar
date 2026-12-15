// End-to-end checks for Shagun (opt-in envelope, privacy, settle, list exclusion).
// Usage: node scripts/shagun-smoke.mjs [http://127.0.0.1:3847]
// Signs up 2 accounts; restart a local server between runs if the signup limit trips.
import assert from "node:assert/strict";

const B = process.argv[2] || "http://127.0.0.1:3847";
const run = Math.random().toString(36).slice(2, 8);

async function call(token, method, path, body) {
  const res = await fetch(B + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function signup(name) {
  const r = await call(null, "POST", "/api/auth/signup", {
    displayName: name,
    email: `${name.toLowerCase()}${run}@example.com`,
    password: "Shagun-pass-12345",
  });
  assert.ok(r.data.accessToken, `signup failed: ${r.status} ${JSON.stringify(r.data)}`);
  return { token: r.data.accessToken, handle: r.data.user.handle, name, user: r.data.user };
}

const receiver = await signup("Neha");
const giver = await signup("Amit");

// Off by default (own page). Make the receiver findable so friends can open /u.
{
  const me = await call(receiver.token, "GET", "/api/users/me");
  assert.equal(me.status, 200);
  assert.equal(me.data.user.acceptsShagun, false);
  assert.equal(me.data.shagun.accepts, false);
  const listed = await call(receiver.token, "PATCH", "/api/users/me", { listed: true });
  assert.equal(listed.status, 200, JSON.stringify(listed.data));
  const page = await call(giver.token, "GET", `/api/users/${receiver.handle}`);
  assert.equal(page.status, 200, JSON.stringify(page.data));
  assert.equal(page.data.shagun.accepts, false);
}

// Opt in (P2P needs UPI first)
{
  const noUpi = await call(receiver.token, "PATCH", "/api/users/me", {
    acceptsShagun: true,
    shagunNote: "Toward the wedding.",
    shagunPrivacy: "NAMED",
  });
  // In p2p mode this should fail without a UPI id; razorpay mode may allow it.
  const health = await call(null, "GET", "/api/health");
  const mode = health.data.payments?.mode || health.data.payments;
  if (mode === "p2p" || health.data.payments?.status === "p2p") {
    assert.equal(noUpi.status, 400, JSON.stringify(noUpi.data));
  }

  const patched = await call(receiver.token, "PATCH", "/api/users/me", {
    upiId: "neha@oksbi",
    acceptsShagun: true,
    shagunNote: "Toward the wedding.",
    shagunPrivacy: "NAMED",
    listed: true,
  });
  assert.equal(patched.status, 200, JSON.stringify(patched.data));
  assert.equal(patched.data.user.acceptsShagun, true);
  assert.equal(patched.data.user.shagunNote, "Toward the wedding.");
  assert.equal(patched.data.user.shagunPrivacy, "NAMED");
  assert.equal(patched.data.user.upiId, "neha@oksbi");

  const me = await call(receiver.token, "GET", "/api/users/me");
  assert.equal(me.data.shagun.accepts, true);
  assert.equal(me.data.shagun.isSelf, true);
  assert.equal(me.data.shagun.canSend, false);
  assert.equal(me.data.shagun.note, "Toward the wedding.");
  assert.deepEqual(me.data.shagun.suggestedPaise, [50100, 110100, 210100]);
  // Standing pot must not appear as a normal list
  assert.ok(
    !me.data.occasions.some((o) => o.occasionType === "SHAGUN" || (o.title || "").toLowerCase().includes("shagun")),
    "SHAGUN pot stays out of the occasion list",
  );
}

// Friend sees Send Shagun
{
  const page = await call(giver.token, "GET", `/api/users/${receiver.handle}`);
  assert.equal(page.status, 200);
  assert.equal(page.data.shagun.accepts, true);
  assert.equal(page.data.shagun.canSend, true);
  assert.equal(page.data.shagun.isSelf, false);
  assert.equal(page.data.profile.acceptsShagun, true);
}

// Cannot send to self
{
  const self = await call(receiver.token, "POST", "/api/shagun", {
    handle: receiver.handle,
    amountRupees: 501,
  });
  assert.equal(self.status, 400, JSON.stringify(self.data));
}

// Unsigned cannot start
assert.equal((await call(null, "POST", "/api/shagun", { handle: receiver.handle, amountRupees: 501 })).status, 401);

// Start payment — p2p UPI deep link, or Razorpay order, or clear refusal
{
  const started = await call(giver.token, "POST", "/api/shagun", {
    handle: receiver.handle,
    amountRupees: 501,
    note: "With love",
  });
  assert.equal(started.status, 201, JSON.stringify(started.data));
  if (started.data.mode === "upi_p2p") {
    assert.equal(started.data.amountPaise, 50100);
    assert.equal(started.data.upiId, "neha@oksbi");
    assert.match(started.data.payUri, /^upi:\/\/pay\?/);
    const confirmed = await call(receiver.token, "POST", `/api/contributions/${started.data.contributionId}/confirm`, {});
    assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
    const me = await call(receiver.token, "GET", "/api/users/me");
    assert.equal(me.data.shagun.count, 1);
    assert.equal(me.data.shagun.totalPaise, 50100);
  } else if (started.data.mode === "razorpay") {
    assert.ok(started.data.orderId);
    assert.equal(started.data.amountPaise, 50100);
  } else {
    assert.fail(JSON.stringify(started.data));
  }
}

// Gift list linked to receiver exposes Or send Shagun handle
{
  const created = await call(giver.token, "POST", "/api/occasions", {
    title: "Neha birthday",
    occasionType: "BIRTHDAY",
    setting: "PERSONAL",
    honoreeName: "Neha",
    linkedHandle: receiver.handle,
    potPrivacy: "NAMED",
    suggestedRupees: [500, 1000],
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const code = created.data.code;
  assert.ok(code, JSON.stringify(created.data));
  const view = await call(giver.token, "GET", `/api/occasions/${code}`);
  assert.equal(view.status, 200, JSON.stringify(view.data));
  const occasion = view.data.occasion || view.data.view?.occasion || view.data;
  assert.equal(
    occasion.shagunHandle || view.data.occasion?.shagunHandle,
    receiver.handle,
    JSON.stringify(view.data),
  );
}

// Anonymous privacy switch
{
  const anon = await call(receiver.token, "PATCH", "/api/users/me", {
    acceptsShagun: true,
    shagunPrivacy: "ANONYMOUS",
  });
  assert.equal(anon.status, 200);
  const me = await call(receiver.token, "GET", "/api/users/me");
  assert.equal(me.data.shagun.privacy, "ANONYMOUS");
  assert.equal(me.data.shagun.received?.anonymous, true);
}

// Settle closes the envelope
{
  const settled = await call(receiver.token, "POST", "/api/shagun/settle", { note: "Enough for now" });
  assert.equal(settled.status, 200, JSON.stringify(settled.data));
  assert.equal(settled.data.ok, true);
  const me = await call(receiver.token, "GET", "/api/users/me");
  assert.equal(me.data.user.acceptsShagun, false);
  assert.equal(me.data.shagun.accepts, false);
  const page = await call(giver.token, "GET", `/api/users/${receiver.handle}`);
  assert.equal(page.data.shagun.accepts, false);
  // Giver cannot start after close
  const again = await call(giver.token, "POST", "/api/shagun", {
    handle: receiver.handle,
    amountRupees: 501,
  });
  assert.ok(again.status === 404 || again.status === 400, JSON.stringify(again.data));
}

// Legal pages mention Shagun
for (const path of ["/faq", "/privacy", "/terms"]) {
  const res = await fetch(B + path);
  assert.equal(res.status, 200, path);
  const html = await res.text();
  assert.match(html, /Shagun/i, `${path} should mention Shagun`);
  assert.match(html, /Secret Santa|Event Planner|festival/i, `${path} should cover the rest of the product`);
}

console.log("shagun-smoke ok");
