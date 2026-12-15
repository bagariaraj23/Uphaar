import { ValidationError } from "@/lib/errors";

/** Basic VPA shape: name@bank (not a full NPCI validator). */
const VPA = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

export function normalizeUpiId(raw: string) {
  return raw.trim().toLowerCase();
}

export function assertUpiId(raw: string) {
  const upiId = normalizeUpiId(raw);
  if (!upiId || !VPA.test(upiId)) {
    throw new ValidationError("Enter a UPI id like name@oksbi or name@paytm.");
  }
  return upiId;
}

export function cleanUpiId(raw: string | undefined | null) {
  if (raw === undefined || raw === null) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return assertUpiId(trimmed);
}

/** Deep link that opens GPay / PhonePe / etc. on phones. Desktop browsers often cannot open it. */
export function upiPayUri(input: {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  note?: string;
}) {
  const am = (input.amountPaise / 100).toFixed(2);
  const params = new URLSearchParams({
    pa: input.upiId,
    pn: input.payeeName.slice(0, 50),
    am,
    cu: "INR",
  });
  const note = (input.note || "").trim().slice(0, 80);
  if (note) params.set("tn", note);
  return `upi://pay?${params.toString()}`;
}
