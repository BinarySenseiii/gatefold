-- Adds podcasts as a source, the place a listener reached in an episode, and
-- when they last read their news.
-- Nothing that exists changes, so the version already running keeps working.
ALTER TYPE "provider" ADD VALUE 'podcast';

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN "seen_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "places" (
    "profile_id" UUID NOT NULL,
    "provider" "provider" NOT NULL,
    "external_id" VARCHAR(400) NOT NULL,
    "seconds" INTEGER NOT NULL,
    "duration" INTEGER NOT NULL,
    "reached_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "places_pkey" PRIMARY KEY ("profile_id","provider","external_id")
);

-- CreateIndex
CREATE INDEX "places_profile_id_reached_at_idx" ON "places"("profile_id", "reached_at" DESC);

-- AddForeignKey
ALTER TABLE "places" ADD CONSTRAINT "places_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Locked like every other table: no policies, so the public Data API returns no rows.
ALTER TABLE "places" ENABLE ROW LEVEL SECURITY;
