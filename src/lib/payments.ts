import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { markPaid } from "@/lib/occasions";
import { AuthorizationError, ExternalServiceError, NotFoundError, ValidationError } from "@/lib/errors";
import { paymentsMode } from "@/lib/payments-mode";
import { safeEqual } from "@/lib/security";
import { assertUpiId, upiPayUri } from "@/lib/upi";

/**
 * Razorpay Checkout collects into the Uphaar merchant account when
 * UPHAAR_PAYMENTS_MODE=razorpay and keys are set. Default mode is p2p:
 * gifter opens a UPI app to the receiver's VPA; organizer/honoree confirms.
 */
export function razorpayReady() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export type StartContributionResult =
  | {
      mode: "razorpay";
      contributionId: string;
      amountPaise: number;
      keyId: string;
      orderId: string;
    }
  | {
      mode: "upi_p2p";
      contributionId: string;
      amountPaise: number;
      upiId: string;
      payeeName: string;
      payUri: string;
      note: string;
    };

export async function startContribution(input: {
  occasionId: string;
  userId: string;
  amountPaise: number;
  note: string;
  itemId: string | null;
  /** Receiver VPA + display name; required in p2p mode. */
  payee?: { upiId: string; displayName: string };
}): Promise<StartContributionResult> {
  const mode = paymentsMode();

  if (mode === "p2p") {
    if (!input.payee?.upiId) {
      throw new ValidationError("They have not added a UPI id yet, so P2P pay cannot start.");
    }
    const upiId = assertUpiId(input.payee.upiId);
    const contribution = await prisma.contribution.create({
      data: {
        occasionId: input.occasionId,
        contributorId: input.userId,
        amountPaise: input.amountPaise,
        note: input.note,
        itemId: input.itemId,
        provider: "upi_p2p",
        status: "pending",
      },
    });
    const payUri = upiPayUri({
      upiId,
      payeeName: input.payee.displayName,
      amountPaise: input.amountPaise,
      note: input.note || "Uphaar",
    });
    return {
      mode: "upi_p2p",
      contributionId: contribution.id,
      amountPaise: contribution.amountPaise,
      upiId,
      payeeName: input.payee.displayName,
      payUri,
      note: input.note,
    };
  }

  if (!razorpayReady()) {
    throw new ExternalServiceError("Payments are not connected yet. Set Razorpay keys or use UPHAAR_PAYMENTS_MODE=p2p.");
  }

  const contribution = await prisma.contribution.create({
    data: {
      occasionId: input.occasionId,
      contributorId: input.userId,
      amountPaise: input.amountPaise,
      note: input.note,
      itemId: input.itemId,
      provider: "razorpay",
      status: "pending",
    },
  });

  const keyId = process.env.RAZORPAY_KEY_ID as string;
  const keySecret = process.env.RAZORPAY_KEY_SECRET as string;
  const receipt = `uphaar_${contribution.id.replace(/-/g, "").slice(0, 20)}`;
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      amount: contribution.amountPaise,
      currency: "INR",
      receipt,
      notes: { contributionId: contribution.id },
    }),
  });
  if (!response.ok) {
    await prisma.contribution.update({
      where: { id: contribution.id },
      data: { status: "failed" },
    });
    throw new ExternalServiceError("Razorpay could not start this payment.");
  }
  const order = (await response.json()) as { id?: string; amount?: number };
  if (!order.id || order.amount !== contribution.amountPaise) {
    await prisma.contribution.update({
      where: { id: contribution.id },
      data: { status: "failed" },
    });
    throw new ExternalServiceError("Razorpay returned an order we will not accept.");
  }
  await prisma.contribution.update({
    where: { id: contribution.id },
    data: { providerOrderId: order.id },
  });
  return {
    mode: "razorpay",
    contributionId: contribution.id,
    amountPaise: contribution.amountPaise,
    keyId,
    orderId: order.id,
  };
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

export async function confirmRazorpay(input: {
  orderId: string;
  paymentId: string;
  signature: string;
  userId: string;
}) {
  if (paymentsMode() !== "razorpay") {
    throw new ValidationError("Razorpay confirm is off. This server is in P2P UPI mode.");
  }
  if (!verifyRazorpaySignature(input.orderId, input.paymentId, input.signature)) {
    throw new ValidationError("Payment signature did not match.");
  }
  const row = await prisma.contribution.findUnique({ where: { providerOrderId: input.orderId } });
  if (!row || row.contributorId !== input.userId) throw new NotFoundError("We could not match that payment.");
  if (row.provider !== "razorpay") throw new ValidationError("This payment has to finish in Razorpay.");
  return markPaid(row.id, input.paymentId);
}

export function verifyWebhook(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

/** Organizer or honoree confirms a P2P UPI chip-in / Shagun after they see it in their UPI app. */
export async function confirmUpiP2pReceived(contributionId: string, confirmerId: string) {
  const row = await prisma.contribution.findUnique({
    where: { id: contributionId },
    include: {
      occasion: { select: { organizerId: true, honoreeId: true, status: true, occasionType: true } },
    },
  });
  if (!row) throw new NotFoundError("That chip-in was not found.");
  if (row.provider !== "upi_p2p") throw new ValidationError("Only P2P UPI chip-ins are confirmed this way.");
  if (row.status === "paid") return row;
  if (row.status !== "pending") throw new ValidationError("This chip-in cannot be confirmed.");
  if (row.occasion.status === "SETTLED") throw new ValidationError("This list is already closed.");

  const allowed =
    row.occasion.organizerId === confirmerId ||
    row.occasion.honoreeId === confirmerId;
  if (!allowed) throw new AuthorizationError("Only the organizer or the receiver can confirm they got the money.");

  return markPaid(row.id, `upi_manual:${confirmerId}:${Date.now()}`, { allowManual: true });
}
