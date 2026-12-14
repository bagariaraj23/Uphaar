import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { ProfileEditor } from "@/components/profile-editor";
import { publicImageUrl } from "@/lib/item-image";
import { safeHttpUrl } from "@/lib/security";

export default async function MePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const wishes = await prisma.wishlistItem.findMany({
    where: { ownerId: viewer.id, occasionId: null, status: { not: "REMOVED" } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      url: true,
      imageUrl: true,
      imageType: true,
      merchant: true,
      note: true,
      amountPaise: true,
      status: true,
      image: { select: { publicId: true } },
    },
  });

  return (
    <main>
      <ProfileEditor
        user={viewer}
        wishes={wishes.map((wish) => ({
          id: wish.id,
          title: wish.title,
          url: safeHttpUrl(wish.url) ?? "",
          imageUrl: publicImageUrl({
            id: wish.id,
            imageType: wish.imageType,
            imageUrl: wish.imageUrl,
            imagePublicId: wish.image?.publicId || undefined,
          }),
          merchant: wish.merchant,
          note: wish.note,
          amountPaise: wish.amountPaise,
          status: wish.status,
        }))}
      />
    </main>
  );
}
