/**
 * UPHAAR_PAYMENTS_MODE:
 * - p2p (default): gifter pays the receiver's UPI via PhonePe/GPay/etc.;
 *   organizer/honoree confirms received. Razorpay code stays unused.
 * - razorpay: Checkout into the Uphaar merchant account (needs keys).
 */
export type PaymentsMode = "p2p" | "razorpay";

export function paymentsMode(): PaymentsMode {
  const raw = (process.env.UPHAAR_PAYMENTS_MODE || "p2p").trim().toLowerCase();
  return raw === "razorpay" ? "razorpay" : "p2p";
}

export function paymentsModeLabel(mode: PaymentsMode = paymentsMode()) {
  return mode === "razorpay" ? "razorpay" : "p2p";
}
