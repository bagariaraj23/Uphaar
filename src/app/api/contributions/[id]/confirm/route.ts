import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { confirmUpiP2pReceived } from "@/lib/payments";

/** Organizer or honoree confirms a P2P UPI payment hit their app. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { id } = await context.params;
  try {
    const row = await confirmUpiP2pReceived(id, viewer.id);
    return json({ ok: true, contributionId: row?.id, status: row?.status });
  } catch (err) {
    return fromError(err);
  }
}
