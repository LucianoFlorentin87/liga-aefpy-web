-- AlterTable
ALTER TABLE "Gamer" ADD COLUMN     "banner" TEXT,
ADD COLUMN     "bio" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "favoriteTeam" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "formation" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "playStyle" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "suspendedUntil" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Meetup" ADD COLUMN     "reminderAt" TIMESTAMP(3),
ADD COLUMN     "roomCode" TEXT;

-- AlterTable
ALTER TABLE "Entry" ADD COLUMN     "ready" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CommunityDevice" (
    "endpoint" TEXT NOT NULL,
    "gamerId" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,

    CONSTRAINT "CommunityDevice_pkey" PRIMARY KEY ("endpoint")
);

-- CreateTable
CREATE TABLE "CommunityResult" (
    "meetupId" TEXT NOT NULL,
    "reporter" TEXT NOT NULL,
    "awayId" TEXT NOT NULL,
    "home" INTEGER NOT NULL,
    "away" INTEGER NOT NULL,
    "evidence" TEXT,
    "state" TEXT NOT NULL DEFAULT 'pending',
    "incident" TEXT,
    "offender" TEXT,
    "decision" TEXT,
    "moderator" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),

    CONSTRAINT "CommunityResult_pkey" PRIMARY KEY ("meetupId")
);

-- CreateIndex
CREATE INDEX "CommunityDevice_gamerId_idx" ON "CommunityDevice"("gamerId");

-- CreateIndex
CREATE INDEX "CommunityResult_state_confirmedAt_idx" ON "CommunityResult"("state", "confirmedAt");

-- AddForeignKey
ALTER TABLE "CommunityDevice" ADD CONSTRAINT "CommunityDevice_gamerId_fkey" FOREIGN KEY ("gamerId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityResult" ADD CONSTRAINT "CommunityResult_meetupId_fkey" FOREIGN KEY ("meetupId") REFERENCES "Meetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityDevice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommunityResult" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "CommunityDevice", "CommunityResult" FROM PUBLIC;
DO $$ BEGIN
IF EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON "CommunityDevice","CommunityResult" FROM anon; END IF;
IF EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON "CommunityDevice","CommunityResult" FROM authenticated; END IF;
END $$;
