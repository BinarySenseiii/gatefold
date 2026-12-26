-- Counts how many wishes the AI service read for each listener today, so one
-- person cannot use up everybody's share.
-- Nothing that exists changes, so the version already running keeps working.
CREATE TABLE "readings" (
    "profile_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "used" INTEGER NOT NULL,

    CONSTRAINT "readings_pkey" PRIMARY KEY ("profile_id")
);

-- AddForeignKey
ALTER TABLE "readings" ADD CONSTRAINT "readings_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Locked like every other table: no policies, so the public Data API returns no rows.
ALTER TABLE "readings" ENABLE ROW LEVEL SECURITY;
