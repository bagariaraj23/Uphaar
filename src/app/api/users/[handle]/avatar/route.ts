import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { deliverStoredImage } from "@/lib/cloudinary";
import { profileVisibleTo } from "@/lib/visibility";
import { santaMates } from "@/lib/santa";

export async function GET(request: Request, context: { params: Promise<{ handle: string }> }) {
  const { handle } = await context.params;
  const [viewer, user] = await Promise.all([
    getViewer(request),
    prisma.user.findUnique({
      where: { handle },
      select: { id: true, listed: true, avatarBytes: true, avatarType: true, avatarPublicId: true },
    }),
  ]);
  if (!user?.avatarType || !(user.avatarBytes || user.avatarPublicId)) {
    return new Response(null, { status: 404 });
  }
  const [visible, mate] = await Promise.all([
    profileVisibleTo(viewer?.id ?? null, user),
    santaMates(viewer?.id ?? null, user.id),
  ]);
  if (!visible && !mate) {
    return new Response(null, { status: 404 });
  }
  const delivered = deliverStoredImage({
    bytes: user.avatarBytes ? new Uint8Array(user.avatarBytes) : null,
    type: user.avatarType,
    publicId: user.avatarPublicId,
    shared: user.listed,
  });
  return delivered ?? new Response(null, { status: 404 });
}
