import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";

import { confirmRazorpay } from "@/lib/payments";

const bodySchema = z
  .object({
    razorpay_order_id: z.string().min(4).max(80).optional(),
    razorpay_payment_id: z.string().min(4).max(80).optional(),
    razorpay_signature: z.string().min(16).max(200).optional(),
    orderId: z.string().min(4).max(80).optional(),
    paymentId: z.string().min(4).max(80).optional(),
    signature: z.string().min(16).max(200).optional(),
  })
  .transform((body) => ({
    orderId: body.razorpay_order_id ?? body.orderId,
    paymentId: body.razorpay_payment_id ?? body.paymentId,
    signature: body.razorpay_signature ?? body.signature,
  }))
  .refine((body) => Boolean(body.orderId && body.paymentId && body.signature), {
    message: "Payment confirmation was incomplete.",
  });

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to confirm a payment.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Payment confirmation was incomplete.");
  try {
    await confirmRazorpay({
      orderId: parsed.data.orderId!,
      paymentId: parsed.data.paymentId!,
      signature: parsed.data.signature!,
      userId: viewer.id,
    });
  } catch (err) {
    return fromError(err);
  }
  return json({ ok: true });
}
