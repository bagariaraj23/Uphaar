import { prisma } from "@/lib/prisma";
import { forgetViewer } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
import { destroyPrivateImage } from "@/lib/cloudinary";

/**
 * Permanently removes the account and personal data.
 * Events the person organized are deleted. Memberships elsewhere are dropped.
 * Contributions and claims they made are removed (amounts on closed pots are not reconstructed).
 */
export async function deleteAccount(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, handle: true, avatarPublicId: true },
  });
  if (!user) return;

  const ownedItems = await prisma.wishlistItem.findMany({
    where: { ownerId: userId },
    select: { id: true, image: { select: { publicId: true } } },
  });
  const itemPublicIds = ownedItems
    .map((row) => row.image?.publicId)
    .filter((id): id is string => Boolean(id));

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { shagunOccasionId: null },
    });

    await tx.santaAssignment.deleteMany({
      where: { OR: [{ santaId: userId }, { gifteeId: userId }] },
    });
    await tx.santaClue.deleteMany({
      where: { OR: [{ santaId: userId }, { gifteeId: userId }] },
    });
    await tx.santaMember.updateMany({
      where: { guessUserId: userId },
      data: { guessUserId: null, guessedAt: null },
    });
    await tx.santaEvent.deleteMany({ where: { organizerId: userId } });

    await tx.plannerEvent.deleteMany({ where: { organizerId: userId } });

    await tx.occasion.updateMany({
      where: { honoreeId: userId },
      data: { honoreeId: null },
    });
    await tx.occasion.updateMany({
      where: { linkedUserId: userId },
      data: { linkedUserId: null },
    });
    await tx.occasion.deleteMany({ where: { organizerId: userId } });

    await tx.claim.deleteMany({ where: { claimerId: userId } });
    await tx.contribution.deleteMany({ where: { contributorId: userId } });
    await tx.wishlistItem.deleteMany({ where: { ownerId: userId } });
    await tx.idempotencyKey.deleteMany({ where: { userId } });

    await tx.user.delete({ where: { id: userId } });
  });

  if (user.avatarPublicId) {
    await destroyPrivateImage(user.avatarPublicId).catch(() => undefined);
  }
  for (const publicId of itemPublicIds) {
    await destroyPrivateImage(publicId).catch(() => undefined);
  }

  forgetViewer(userId);
  await cacheDel(`profile:${user.handle}`);
}
