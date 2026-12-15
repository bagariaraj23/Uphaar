"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UpiPayPanel, type UpiPayStart } from "@/components/upi-pay-panel";
import { api } from "@/lib/client";
import { formatInr } from "@/lib/money";
import { openRazorpayCheckout, type RazorpayOrderStart } from "@/lib/razorpay-checkout";

export type ShagunView = {
  accepts: boolean;
  note?: string;
  privacy?: "NAMED" | "ANONYMOUS";
  privacyCopy?: { body: string; gifterLine: string; title: string };
  suggestedPaise?: number[];
  totalPaise?: number;
  count?: number;
  open?: boolean;
  isSelf?: boolean;
  canSend?: boolean;
  hasUpi?: boolean;
  paymentsMode?: "p2p" | "razorpay";
  myContributions?: { id: string; amountPaise: number; note: string; createdAt: string }[];
  pendingConfirm?: {
    id: string;
    amountPaise: number;
    note: string;
    createdAt: string;
    from: { displayName: string; handle: string };
  }[];
  received?: {
    totalPaise: number;
    count: number;
    anonymous: boolean;
    lines: { id: string; amountPaise: number; note: string; createdAt: string; from: { displayName: string; handle: string } }[] | null;
  } | null;
};

type PayStart = RazorpayOrderStart | UpiPayStart;

export function ShagunEnvelope({
  handle,
  displayName,
  signedIn,
  shagun,
}: {
  handle: string;
  displayName: string;
  signedIn: boolean;
  shagun: ShagunView;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const defaults = shagun.suggestedPaise?.length ? shagun.suggestedPaise : [50_100, 110_100, 210_100];
  const [amount, setAmount] = useState(String((defaults[1] ?? defaults[0]) / 100));
  const [note, setNote] = useState("");
  const [settleNote, setSettleNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [upiStarted, setUpiStarted] = useState<UpiPayStart | null>(null);
  const first = displayName.split(" ")[0] || displayName;
  const anonymous = shagun.privacy === "ANONYMOUS";
  const p2p = (shagun.paymentsMode ?? "p2p") === "p2p";

  if (!shagun.accepts) return null;

  async function send() {
    setBusy(true);
    setError("");
    try {
      const rupees = Number(amount);
      if (!Number.isInteger(rupees) || rupees < 10) throw new Error("Enter a whole number of rupees, at least ₹10.");
      const started = await api<PayStart>("/api/shagun", {
        method: "POST",
        body: JSON.stringify({ handle, amountRupees: rupees, note }),
      });
      if (started.mode === "upi_p2p") {
        setUpiStarted(started);
        return;
      }
      await openRazorpayCheckout(started, { description: "Shagun" });
      setOpen(false);
      setNote("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not go through.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmPending(id: string) {
    setBusy(true);
    setError("");
    try {
      await api(`/api/contributions/${id}/confirm`, { method: "POST", body: "{}" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm.");
    } finally {
      setBusy(false);
    }
  }

  async function settle() {
    setBusy(true);
    setError("");
    try {
      await api("/api/shagun/settle", { method: "POST", body: JSON.stringify({ note: settleNote }) });
      setSettleOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not close the envelope.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="shagun"
      className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-[color-mix(in_oklab,var(--primary)_6%,transparent)] p-5"
      data-testid="shagun-envelope"
    >
      <p className="kicker">Shagun</p>
      <h2 className="mt-1 text-3xl">A cash blessing for {first}</h2>
      {shagun.note ? <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{shagun.note}</p> : null}
      <p className="mt-2 text-sm text-muted-foreground">
        {anonymous
          ? "Anonymous envelope. They will not see who sent it, or how much each person sent."
          : "Named envelope. They will see your name and amount. Other gifters will not."}
        {p2p
          ? " Friends pay your UPI directly; you confirm when it arrives."
          : " Paid through Razorpay into Uphaar until payout exists."}
      </p>
      {(shagun.count ?? 0) > 0 && (
        <p className="mt-3 text-sm">
          {formatInr(shagun.totalPaise ?? 0)}
          {" · "}
          {shagun.count} blessing{shagun.count === 1 ? "" : "s"} so far
        </p>
      )}

      {shagun.isSelf ? (
        <div className="mt-4 space-y-3">
          {(shagun.pendingConfirm?.length ?? 0) > 0 && (
            <div className="space-y-2 rounded-xl border border-border p-3">
              <p className="text-sm font-medium">Waiting for you to confirm</p>
              <p className="text-xs text-muted-foreground">Mark received only after you see the credit in your UPI app.</p>
              {shagun.pendingConfirm!.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2 text-sm">
                  <span>
                    <span className="font-medium">{row.from.displayName}</span>
                    {" · "}
                    {formatInr(row.amountPaise)}
                    {row.note ? ` · ${row.note}` : ""}
                  </span>
                  <Button type="button" className="h-8" disabled={busy} onClick={() => void confirmPending(row.id)}>
                    Confirm received
                  </Button>
                </div>
              ))}
            </div>
          )}
          {shagun.received?.anonymous ? (
            <p className="text-sm text-muted-foreground">Anonymous Shagun stays without names. You only see the total.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {(shagun.received?.lines ?? []).slice(0, 8).map((line) => (
                <li key={line.id} className="border-b border-border py-2">
                  <span className="font-medium">{line.from.displayName}</span>
                  {" · "}
                  {formatInr(line.amountPaise)}
                  {line.note ? ` · ${line.note}` : ""}
                </li>
              ))}
            </ul>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="button" variant="outline" className="h-10" onClick={() => setSettleOpen(true)}>
            Close envelope for now
          </Button>
        </div>
      ) : shagun.canSend ? (
        <Button type="button" className="mt-4 h-10" onClick={() => { setUpiStarted(null); setOpen(true); }}>
          Send Shagun
        </Button>
      ) : !signedIn ? (
        <p className="mt-4 text-sm text-muted-foreground">
          <Link href={`/login?next=${encodeURIComponent(`/u/${handle}`)}`} className="underline underline-offset-4">
            Sign in
          </Link>{" "}
          to send Shagun.
        </p>
      ) : null}

      {(shagun.myContributions?.length ?? 0) > 0 && !shagun.isSelf && (
        <div className="mt-4">
          <p className="kicker">Your Shagun</p>
          <ul className="mt-1 text-sm">
            {shagun.myContributions!.map((row) => (
              <li key={row.id} className="py-1">
                {formatInr(row.amountPaise)}
                {row.note ? ` · ${row.note}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setUpiStarted(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Shagun</DialogTitle>
            <DialogDescription>{shagun.privacyCopy?.gifterLine ?? `A cash blessing for ${first}.`}</DialogDescription>
          </DialogHeader>
          {upiStarted ? (
            <UpiPayPanel
              started={upiStarted}
              onDone={() => {
                setOpen(false);
                setUpiStarted(null);
                setNote("");
                router.refresh();
              }}
            />
          ) : (
            <>
              <div className={`banner ${anonymous ? "banner-anonymous" : "banner-named"}`}>
                <p className="text-sm leading-6">
                  {anonymous
                    ? "Anonymous. Pay whatever you like. They will not see that it was you."
                    : "They will see your name and this amount. Other people will not."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {defaults.map((paise) => (
                  <Button key={paise} type="button" variant="outline" className="h-8" onClick={() => setAmount(String(paise / 100))}>
                    {formatInr(paise)}
                  </Button>
                ))}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shagun-amount">Amount in rupees</Label>
                <Input id="shagun-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shagun-note">Note, optional</Label>
                <Input id="shagun-note" value={note} onChange={(event) => setNote(event.target.value)} className="h-10" placeholder="With love" />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button className="h-10" disabled={busy} onClick={() => void send()}>
                {busy ? "Opening…" : p2p ? `Pay ${amount ? `₹${amount}` : ""} on UPI` : `Send ${amount ? `₹${amount}` : "Shagun"}`}
              </Button>
              <p className="text-xs text-muted-foreground">
                {p2p
                  ? "Opens your UPI app to pay them directly. The pot updates after they confirm the credit — Uphaar does not see the bank transfer."
                  : "Paid through Razorpay Checkout into Uphaar’s merchant account."}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={settleOpen} onOpenChange={setSettleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Close Shagun for now</DialogTitle>
            <DialogDescription>
              New blessings stop. This only closes the envelope on Uphaar. You can turn Accept Shagun on again later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="settle-note">Note, optional</Label>
            <Input id="settle-note" value={settleNote} onChange={(event) => setSettleNote(event.target.value)} className="h-10" placeholder="Used for the ceremony" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="h-10" disabled={busy} onClick={() => void settle()}>
            {busy ? "Closing…" : "Close envelope"}
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
