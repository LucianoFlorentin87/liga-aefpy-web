-- AlterTable
ALTER TABLE "Entry" ADD COLUMN     "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Gamer" ADD COLUMN     "lastSeen" TIMESTAMP(3),
ADD COLUMN     "seenAlerts" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Meetup" ADD COLUMN     "champion" TEXT,
ADD COLUMN     "cover" TEXT,
ADD COLUMN     "format" TEXT NOT NULL DEFAULT 'Libre',
ADD COLUMN     "prize" TEXT,
ADD COLUMN     "winners" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "GameMessage" (
    "id" TEXT NOT NULL,
    "meetupId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameMessage_meetupId_sentAt_idx" ON "GameMessage"("meetupId", "sentAt");

-- AddForeignKey
ALTER TABLE "GameMessage" ADD CONSTRAINT "GameMessage_meetupId_fkey" FOREIGN KEY ("meetupId") REFERENCES "Meetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameMessage" ADD CONSTRAINT "GameMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

