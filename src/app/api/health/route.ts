import { databaseStore } from "@/lib/database-url";
import { prisma } from "@/lib/prisma";
import { json } from "@/lib/http";
import { razorpayReady } from "@/lib/payments";
import { paymentsMode } from "@/lib/payments-mode";
import { cloudinaryConfigured } from "@/lib/cloudinary";
import { redisConfigured } from "@/lib/redis";

export async function GET() {
  let database = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "down";
  }
  const mode = paymentsMode();
  return json({
    ok: database === "ok",
    database,
    store: databaseStore(),
    payments: {
      mode,
      razorpay: razorpayReady() ? "ready" : "off",
      status: mode === "p2p" ? "p2p" : razorpayReady() ? "ready" : "off",
    },
    cache: redisConfigured() ? "redis" : "memory",
    media: cloudinaryConfigured() ? "cloudinary" : "database",
  });
}
