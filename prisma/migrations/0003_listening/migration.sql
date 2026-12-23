-- Adds what listening statistics need. Only new columns with defaults, so the
-- version of the app that is already running keeps working.
ALTER TABLE "plays" ADD COLUMN "play_id" UUID,
ADD COLUMN "artist_id" VARCHAR(400),
ADD COLUMN "times" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "carried" BOOLEAN NOT NULL DEFAULT false;

-- A play sent twice is kept once.
CREATE UNIQUE INDEX "plays_profile_id_play_id_key" ON "plays"("profile_id", "play_id");
