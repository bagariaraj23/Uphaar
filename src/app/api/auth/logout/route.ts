import { cookies } from "next/headers";
import { AuthService, REFRESH_COOKIE, forgetViewer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { blockedOrigin, clearSession } from "@/lib/http";

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => ({}))) as {
    refreshToken?: string;
    logoutAll?: boolean;
  };
  const jar = await cookies();
  const refreshToken = body.refreshToken || jar.get(REFRESH_COOKIE)?.value;
  const logoutAll = body.logoutAll === true;

  if (logoutAll) {
    let userId: string | undefined;
    if (refreshToken) {
      const row = await prisma.jWTRefreshToken.findUnique({
        where: { refreshToken: AuthService.refreshHash(refreshToken) },
        select: { userId: true },
      });
      userId = row?.userId ?? AuthService.verifyRefreshToken(refreshToken)?.userId;
    }
    if (userId) {
      // Drop every refresh row and bump sessionVersion so other devices fail
      // on the next API call, not only after their access JWT expires.
      await AuthService.revokeAllRefreshTokens(userId);
      await prisma.user.update({
        where: { id: userId },
        data: { sessionVersion: { increment: 1 } },
      });
      forgetViewer(userId);
    }
  } else if (refreshToken) {
    await AuthService.revokeRefreshToken(refreshToken);
  }

  return clearSession();
}
