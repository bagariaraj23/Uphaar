-- AlterEnum
ALTER TYPE "OccasionType" ADD VALUE IF NOT EXISTS 'SHAGUN';

-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "accepts_shagun" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "shagun_note" TEXT NOT NULL DEFAULT '';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "shagun_privacy" "PotPrivacy" NOT NULL DEFAULT 'NAMED';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "shagun_occasion_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_shagun_occasion_id_key" ON "users"("shagun_occasion_id");
CREATE INDEX IF NOT EXISTS "users_accepts_shagun_idx" ON "users"("accepts_shagun");
CREATE INDEX IF NOT EXISTS "occasions_occasion_type_status_idx" ON "occasions"("occasion_type", "status");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_shagun_occasion_id_fkey'
  ) THEN
    ALTER TABLE "users" ADD CONSTRAINT "users_shagun_occasion_id_fkey"
      FOREIGN KEY ("shagun_occasion_id") REFERENCES "occasions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
