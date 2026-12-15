import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/auth";
import { publicImageUrl } from "@/lib/item-image";
import { safeHttpUrl } from "@/lib/security";
import { timed } from "@/lib/timing";

const filled = [
  { bio: { not: "" } },
  { likes: { not: "" } },
  { dislikes: { not: "" } },
  { giftNote: { not: "" } },
  { avatarType: { not: "" } },
  { items: { some: { occasionId: null, status: { not: "REMOVED" as const } } } },
];

/** People the viewer already shares a list with (distinct user ids). Uses the membership indexes in two short lookups. */
async function friendIdsFor(viewerId: string) {
  const mine = await prisma.occasionMember.findMany({
    where: { userId: viewerId },
    select: { occasionId: true },
  });
  if (mine.length === 0) return [] as string[];
  const mates = await prisma.occasionMember.findMany({
    where: { occasionId: { in: mine.map((row) => row.occasionId) }, userId: { not: viewerId } },
    select: { userId: true },
    distinct: ["userId"],
  });
  return mates.map((row) => row.userId);
}

export async function peopleFor(viewerId: string, query: string) {
  return timed("peopleFor", async () => {
    const text = query.trim();
    const handle = slugify(text);
    const friendIds = await friendIdsFor(viewerId);
    const friendSet = new Set(friendIds);

    const users = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: viewerId } },
          ...(text
            ? [
                {
                  OR: [
                    { displayName: { contains: text, mode: "insensitive" as const } },
                    { city: { contains: text, mode: "insensitive" as const } },
                    { likes: { contains: text, mode: "insensitive" as const } },
                    { dislikes: { contains: text, mode: "insensitive" as const } },
                    { bio: { contains: text, mode: "insensitive" as const } },
                    ...(handle ? [{ handle: { contains: handle, mode: "insensitive" as const } }] : []),
                  ],
                },
              ]
            : []),
          {
            OR: [
              ...(friendIds.length ? [{ id: { in: friendIds } }] : []),
              { listed: true, OR: filled },
            ],
          },
        ],
      },
      select: {
        id: true,
        handle: true,
        displayName: true,
        bio: true,
        likes: true,
        dislikes: true,
        city: true,
        giftNote: true,
        avatarType: true,
        avatarPublicId: true,
        birthdayDay: true,
        birthdayMonth: true,
        items: {
          where: { occasionId: null, status: { not: "REMOVED" } },
          orderBy: { createdAt: "desc" },
          take: 3,
          select: {
            id: true,
            title: true,
            url: true,
            imageUrl: true,
            imageType: true,
            amountPaise: true,
            merchant: true,
            image: { select: { publicId: true } },
          },
        },
      },
      take: 48,
    });

    return users
      .map((user) => ({
        handle: user.handle,
        displayName: user.displayName,
        bio: user.bio,
        likes: user.likes,
        dislikes: user.dislikes,
        city: user.city,
        giftNote: user.giftNote,
        hasAvatar: Boolean(user.avatarType),
        avatarPublicId: user.avatarPublicId,
        birthdayDay: user.birthdayDay,
        birthdayMonth: user.birthdayMonth,
        friend: friendSet.has(user.id),
        wishes: user.items.map((item) => ({
          id: item.id,
          title: item.title,
          url: safeHttpUrl(item.url) ?? "",
          imageUrl: publicImageUrl({
            id: item.id,
            imageType: item.imageType,
            imageUrl: item.imageUrl,
            imagePublicId: item.image?.publicId || undefined,
          }),
          amountPaise: item.amountPaise,
          merchant: item.merchant,
        })),
      }))
      .sort((a, b) => Number(b.friend) - Number(a.friend) || a.displayName.localeCompare(b.displayName));
  });
}
