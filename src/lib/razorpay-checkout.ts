import { api } from "@/lib/client";

/** Order fields returned by POST /api/contributions or POST /api/shagun. */
export type RazorpayOrderStart = {
  mode: "razorpay";
  keyId?: string;
  orderId?: string;
  amountPaise: number;
  contributionId: string;
};

type RazorpayConstructor = new (options: unknown) => { open: () => void };

function razorpayCtor(): RazorpayConstructor {
  const Razorpay = (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
  if (!Razorpay) throw new Error("Could not load Razorpay.");
  return Razorpay;
}

async function loadCheckoutScript() {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay."));
    document.body.appendChild(script);
  });
}

/**
 * Opens Razorpay Checkout for an existing order. Money settles to the Uphaar
 * merchant account (not the receiver). UPI/cards appear when enabled on that account.
 * After pay, posts the signed payload to /api/payments/razorpay/verify.
 */
export async function openRazorpayCheckout(
  started: RazorpayOrderStart,
  options: { description: string },
) {
  if (!started.keyId || !started.orderId) {
    throw new Error("Payments are not connected yet. Add Razorpay keys on the server.");
  }
  await loadCheckoutScript();
  const Razorpay = razorpayCtor();
  await new Promise<void>((resolve, reject) => {
    const checkout = new Razorpay({
      key: started.keyId,
      amount: started.amountPaise,
      currency: "INR",
      name: "Uphaar",
      description: options.description,
      order_id: started.orderId,
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          await api("/api/payments/razorpay/verify", {
            method: "POST",
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          resolve();
        } catch (err) {
          reject(err);
        }
      },
      modal: { ondismiss: () => reject(new Error("Payment was closed before it finished.")) },
    });
    checkout.open();
  });
}
