import { z } from "zod";
import { forgetViewer, getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { settleShagun } from "@/lib/shagun";
import { cacheDel } from "@/lib/cache";

const bodySchema = z.object({
  note: z.string().max(400).optional().default(""),
});

/** Receiver closes their standing Shagun envelope for now. */
export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return error("Check the note and try again.");
  try {
    const result = await settleShagun(viewer.id, parsed.data.note);
    forgetViewer(viewer.id);
    await cacheDel(`profile:${viewer.handle}`);
    return json(result);
  } catch (err) {
    return fromError(err);
  }
}
