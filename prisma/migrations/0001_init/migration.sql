-- CreateEnum
CREATE TYPE "provider" AS ENUM ('audius', 'archive');

-- CreateEnum
CREATE TYPE "saved_kind" AS ENUM ('track', 'album', 'artist');

-- CreateEnum
CREATE TYPE "visibility" AS ENUM ('private', 'public');

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "display_name" VARCHAR(60) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tastes" (
    "profile_id" UUID NOT NULL,
    "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "moods" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "onboarded_at" TIMESTAMPTZ(3),

    CONSTRAINT "tastes_pkey" PRIMARY KEY ("profile_id")
);

-- CreateTable
CREATE TABLE "saved_items" (
    "profile_id" UUID NOT NULL,
    "kind" "saved_kind" NOT NULL,
    "provider" "provider" NOT NULL,
    "external_id" VARCHAR(400) NOT NULL,
    "saved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_items_pkey" PRIMARY KEY ("profile_id","kind","provider","external_id")
);

-- CreateTable
CREATE TABLE "playlists" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500) NOT NULL DEFAULT '',
    "visibility" "visibility" NOT NULL DEFAULT 'private',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "playlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playlist_items" (
    "id" UUID NOT NULL,
    "playlist_id" UUID NOT NULL,
    "provider" "provider" NOT NULL,
    "external_id" VARCHAR(400) NOT NULL,
    "position" VARCHAR(200) COLLATE "C" NOT NULL,
    "added_by_id" UUID,
    "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "playlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plays" (
    "id" BIGSERIAL NOT NULL,
    "profile_id" UUID NOT NULL,
    "provider" "provider" NOT NULL,
    "external_id" VARCHAR(400) NOT NULL,
    "seconds" INTEGER NOT NULL,
    "played_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plays_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_items_profile_id_saved_at_idx" ON "saved_items"("profile_id", "saved_at" DESC);

-- CreateIndex
CREATE INDEX "playlists_owner_id_updated_at_idx" ON "playlists"("owner_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "playlist_items_playlist_id_position_idx" ON "playlist_items"("playlist_id", "position");

-- CreateIndex
CREATE INDEX "playlist_items_added_by_id_idx" ON "playlist_items"("added_by_id");

-- CreateIndex
CREATE INDEX "plays_profile_id_played_at_idx" ON "plays"("profile_id", "played_at" DESC);

-- AddForeignKey
ALTER TABLE "tastes" ADD CONSTRAINT "tastes_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_items" ADD CONSTRAINT "saved_items_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlists" ADD CONSTRAINT "playlists_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_playlist_id_fkey" FOREIGN KEY ("playlist_id") REFERENCES "playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plays" ADD CONSTRAINT "plays_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Lock every table. The app reads and writes through the server with Prisma, so
-- the public Data API gets no policies and therefore no rows.
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tastes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "saved_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "playlists" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "playlist_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "plays" ENABLE ROW LEVEL SECURITY;
