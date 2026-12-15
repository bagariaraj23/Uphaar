import type { PotPrivacy } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { publicCode, privacyCopy } from "@/lib/occasions";
import { AuthorizationError, NotFoundError, ValidationError } from "@/lib/errors";
import { cleanText } from "@/lib/security";
import { startContribution } from "@/lib/payments";
import { paymentsMode } from "@/lib/payments-mode";
import { formatInr } from "@/lib/money";
import { assertUpiId } from "@/lib/upi";

/** Auspicious default chips for a cash blessing. */
export const SHAGUN_SUGGESTED_PAISE = [50_100, 110_100, 210_100];

export function shagunSuggestedLabel(paise: number) {
  return formatInr(paise);
}

/** Create or reopen the standing SHAGUN pot for this person. */
export async function ensureShagunOccasion(user: {
  id: string;
  handle: string;
  displayName: string;
  shagunOccasionId: string | null;
  shagunPrivacy: PotPrivacy;
  shagunNote: string;
}) {
  if (user.shagunOccasionId) {
    const existing = await prisma.occasion.findUnique({ where: { id: user.shagunOccasionId } });
    if (existing) {
      if (existing.status === "SETTLED") {
        await prisma.occasion.update({
          where: { id: existing.id },
          data: {
            status: "OPEN",
            settlementNote: "",
            potPrivacy: user.shagunPrivacy,
            note: cleanText(user.shagunNote, 280),
            suggestedPaise: SHAGUN_SUGGESTED_PAISE,
          },
        });
      } else {
        await prisma.occasion.update({
          where: { id: existing.id },
          data: {
            potPrivacy: user.shagunPrivacy,
            note: cleanText(user.shagunNote, 280),
            suggestedPaise: SHAGUN_SUGGESTED_PAISE,
            honoreeName: cleanText(user.displayName, 60),
          },
        });
      }
      return existing.id;
    }
  }

  let code = publicCode(`shagun-${user.handle}`);
  for (let i = 0; i < 4; i += 1) {
    const hit = await prisma.occasion.findUnique({ where: { code }, select: { id: true } });
    if (!hit) break;
    code = publicCode(`shagun-${user.handle}`);
  }

  const occasion = await prisma.occasion.create({
    data: {
      code,
      title: cleanText(`Shagun for ${user.displayName}`, 80),
      occasionType: "SHAGUN",
      setting: "PERSONAL",
      note: cleanText(user.shagunNote, 280),
      organizerId: user.id,
      honoreeId: user.id,
      honoreeName: cleanText(user.displayName, 60),
      linkedUserId: user.id,
      potPrivacy: user.shagunPrivacy,
      suggestedPaise: SHAGUN_SUGGESTED_PAISE,
      members: { create: [{ userId: user.id, role: "HONOREE" }] },
    },
  });
  await prisma.user.update({
    where: { id: user.id },
    data: { shagunOccasionId: occasion.id },
  });
  return occasion.id;
}

export async function setShagunSettings(
  userId: string,
  input: { acceptsShagun: boolean; shagunNote?: string; shagunPrivacy?: PotPrivacy },
) {
  const note = input.shagunNote !== undefined ? cleanText(input.shagunNote, 280) : undefined;
  const privacy = input.shagunPrivacy;
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      handle: true,
      displayName: true,
      shagunOccasionId: true,
      shagunPrivacy: true,
      shagunNote: true,
      acceptsShagun: true,
      upiId: true,
    },
  });
  if (!current) throw new NotFoundError("Sign in again.");

  const nextPrivacy = privacy ?? current.shagunPrivacy;
  const nextNote = note ?? current.shagunNote;

  if (input.acceptsShagun) {
    if (paymentsMode() === "p2p" && !current.upiId) {
      throw new ValidationError("Add your UPI id before accepting Shagun. Friends pay you directly in GPay or PhonePe.");
    }
    if (paymentsMode() === "p2p" && current.upiId) assertUpiId(current.upiId);
    const occasionId = await ensureShagunOccasion({
      ...current,
      shagunPrivacy: nextPrivacy,
      shagunNote: nextNote,
    });
    return prisma.user.update({
      where: { id: userId },
      data: {
        acceptsShagun: true,
        shagunNote: nextNote,
        shagunPrivacy: nextPrivacy,
        shagunOccasionId: occasionId,
      },
      select: {
        acceptsShagun: true,
        shagunNote: true,
        shagunPrivacy: true,
        shagunOccasionId: true,
      },
    });
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      acceptsShagun: false,
      shagunNote: nextNote,
      shagunPrivacy: nextPrivacy,
    },
    select: {
      acceptsShagun: true,
      shagunNote: true,
      shagunPrivacy: true,
      shagunOccasionId: true,
    },
  });
}

/** Public strip + optional receiver ledger for a profile page. */
export async function shagunForProfile(
  owner: {
    id: string;
    handle: string;
    displayName: string;
    acceptsShagun: boolean;
    shagunNote: string;
    shagunPrivacy: PotPrivacy;
    shagunOccasionId: string | null;
    upiId?: string;
  },
  viewerId: string | null,
) {
  if (!owner.acceptsShagun || !owner.shagunOccasionId) {
    return { accepts: false as const };
  }
  const occasion = await prisma.occasion.findUnique({
    where: { id: owner.shagunOccasionId },
    select: {
      id: true,
      code: true,
      status: true,
      potPrivacy: true,
      note: true,
      suggestedPaise: true,
      settlementNote: true,
    },
  });
  if (!occasion || occasion.status === "SETTLED") {
    return { accepts: false as const };
  }

  const [paid, pending] = await Promise.all([
    prisma.contribution.findMany({
      where: { occasionId: occasion.id, status: "paid" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        amountPaise: true,
        note: true,
        createdAt: true,
        contributorId: true,
        contributor: { select: { displayName: true, handle: true } },
      },
    }),
    viewerId === owner.id
      ? prisma.contribution.findMany({
          where: { occasionId: occasion.id, status: "pending", provider: "upi_p2p" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            amountPaise: true,
            note: true,
            createdAt: true,
            contributor: { select: { displayName: true, handle: true } },
          },
        })
      : Promise.resolve([]),
  ]);
  const totalPaise = paid.reduce((sum, row) => sum + row.amountPaise, 0);
  const isSelf = viewerId === owner.id;
  const named = occasion.potPrivacy === "NAMED";
  const privacy = privacyCopy(occasion.potPrivacy, owner.displayName.split(" ")[0] || owner.displayName);

  return {
    accepts: true as const,
    note: occasion.note || owner.shagunNote,
    privacy: occasion.potPrivacy,
    privacyCopy: privacy,
    suggestedPaise: occasion.suggestedPaise.length ? occasion.suggestedPaise : SHAGUN_SUGGESTED_PAISE,
    totalPaise,
    count: paid.length,
    open: occasion.status === "OPEN",
    isSelf,
    canSend: Boolean(viewerId && viewerId !== owner.id),
    hasUpi: Boolean(owner.upiId),
    paymentsMode: paymentsMode(),
    myContributions: viewerId
      ? paid
          .filter((row) => row.contributorId === viewerId)
          .map((row) => ({
            id: row.id,
            amountPaise: row.amountPaise,
            note: row.note,
            createdAt: row.createdAt.toISOString(),
          }))
      : [],
    pendingConfirm: isSelf
      ? pending.map((row) => ({
          id: row.id,
          amountPaise: row.amountPaise,
          note: row.note,
          createdAt: row.createdAt.toISOString(),
          from: { displayName: row.contributor.displayName, handle: row.contributor.handle },
        }))
      : [],
    received:
      isSelf
        ? {
            totalPaise,
            count: paid.length,
            lines: named
              ? paid.map((row) => ({
                  id: row.id,
                  amountPaise: row.amountPaise,
                  note: row.note,
                  createdAt: row.createdAt.toISOString(),
                  from: { displayName: row.contributor.displayName, handle: row.contributor.handle },
                }))
              : null,
            anonymous: !named,
          }
        : null,
  };
}

export async function startShagun(input: {
  viewerId: string;
  handle: string;
  amountPaise: number;
  note: string;
}) {
  const owner = await prisma.user.findUnique({
    where: { handle: input.handle },
    select: {
      id: true,
      handle: true,
      displayName: true,
      acceptsShagun: true,
      shagunNote: true,
      shagunPrivacy: true,
      shagunOccasionId: true,
      upiId: true,
    },
  });
  if (!owner?.acceptsShagun) throw new NotFoundError("They are not accepting Shagun right now.");
  if (owner.id === input.viewerId) throw new ValidationError("You cannot send Shagun to yourself.");

  const occasionId = await ensureShagunOccasion(owner);
  const occasion = await prisma.occasion.findUnique({ where: { id: occasionId } });
  if (!occasion || occasion.status === "SETTLED") {
    throw new ValidationError("Their Shagun envelope is closed for now.");
  }

  return startContribution({
    occasionId,
    userId: input.viewerId,
    amountPaise: input.amountPaise,
    note: cleanText(input.note, 180),
    itemId: null,
    payee: owner.upiId
      ? { upiId: owner.upiId, displayName: owner.displayName }
      : undefined,
  });
}

export async function settleShagun(viewerId: string, note: string) {
  const user = await prisma.user.findUnique({
    where: { id: viewerId },
    select: { shagunOccasionId: true, acceptsShagun: true },
  });
  if (!user?.shagunOccasionId) throw new NotFoundError("You have no Shagun envelope yet.");
  const occasion = await prisma.occasion.findUnique({
    where: { id: user.shagunOccasionId },
    include: { contributions: { where: { status: "paid" } } },
  });
  if (!occasion || occasion.occasionType !== "SHAGUN") throw new NotFoundError("You have no Shagun envelope yet.");
  if (occasion.organizerId !== viewerId && occasion.honoreeId !== viewerId) {
    throw new AuthorizationError("Only you can close your Shagun envelope.");
  }
  if (occasion.status === "SETTLED") throw new ValidationError("This envelope is already closed.");

  const cleaned = cleanText(note, 400);
  const total = occasion.contributions.reduce((sum, row) => sum + row.amountPaise, 0);
  await prisma.$transaction([
    prisma.occasion.update({
      where: { id: occasion.id },
      data: { status: "SETTLED", settlementNote: cleaned },
    }),
    prisma.ledgerEntry.create({
      data: {
        occasionId: occasion.id,
        entryType: "settle",
        amountPaise: total,
        note: cleaned || "Shagun envelope closed",
      },
    }),
    prisma.user.update({
      where: { id: viewerId },
      data: { acceptsShagun: false },
    }),
  ]);
  return { ok: true as const, totalPaise: total };
}
