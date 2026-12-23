-- AlterTable
ALTER TABLE "playlists" ADD COLUMN "invite_key" VARCHAR(64),
ADD COLUMN "rules" JSONB;

-- CreateTable
CREATE TABLE "playlist_editors" (
    "playlist_id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "playlist_editors_pkey" PRIMARY KEY ("playlist_id","profile_id")
);

-- CreateIndex
CREATE INDEX "playlist_editors_profile_id_idx" ON "playlist_editors"("profile_id");

-- AddForeignKey
ALTER TABLE "playlist_editors" ADD CONSTRAINT "playlist_editors_playlist_id_fkey" FOREIGN KEY ("playlist_id") REFERENCES "playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlist_editors" ADD CONSTRAINT "playlist_editors_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Locked like every other table: no policies, so the public Data API returns no rows.
ALTER TABLE "playlist_editors" ENABLE ROW LEVEL SECURITY;
