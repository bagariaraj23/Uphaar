import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { parseChipRupees } from "@/lib/security";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { startShagun } from "@/lib/shagun";

const bodySchema = z.object({
  handle: z.string().trim().min(2).max(40),
  amountRupees: z.number().int(),
  note: z.string().max(180).optional().default(""),
});

/** Start a Razorpay order for a cash blessing on someone's page. */
export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to send Shagun.", 401);
  if (!(await rateLimit(`shagun:${viewer.id}:${clientAddress(request)}`, 20, 60 * 60 * 1000))) {
    return error("Too many Shagun attempts. Try again later.", 429);
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Enter an amount for Shagun.");
  try {
    const payment = await startShagun({
      viewerId: viewer.id,
      handle: parsed.data.handle.toLowerCase(),
      amountPaise: parseChipRupees(parsed.data.amountRupees),
      note: parsed.data.note,
    });
    return json(payment, 201);
  } catch (err) {
    return fromError(err);
  }
}
