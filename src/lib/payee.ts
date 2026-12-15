import { prisma } from "@/lib/prisma";
import { ValidationError } from "@/lib/errors";
import { paymentsMode } from "@/lib/payments-mode";

/** Who should receive a P2P UPI chip-in for this occasion. */
export async function resolveOccasionPayee(occasionId: string) {
  const occasion = await prisma.occasion.findUnique({
    where: { id: occasionId },
    select: {
      honoree: { select: { upiId: true, displayName: true } },
      linkedUser: { select: { upiId: true, displayName: true } },
      organizer: { select: { upiId: true, displayName: true } },
    },
  });
  if (!occasion) throw new ValidationError("That list was not found.");

  const candidates = [occasion.honoree, occasion.linkedUser, occasion.organizer];
  for (const person of candidates) {
    if (person?.upiId) {
      return { upiId: person.upiId, displayName: person.displayName };
    }
  }
  if (paymentsMode() === "p2p") {
    throw new ValidationError(
      "Nobody on this list has a UPI id yet. The receiver or organizer should add one on their page.",
    );
  }
  return undefined;
}
