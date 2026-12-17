ALTER TABLE "Meetup" ADD COLUMN "roomCreatorId" TEXT;
UPDATE "Meetup" SET "roomCreatorId" = "hostId" WHERE "roomCode" IS NOT NULL;
