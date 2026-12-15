-- CreateTable
CREATE TABLE "Gamer" (
    "id" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "platforms" TEXT[],
    "country" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "division" INTEGER NOT NULL,
    "hours" TEXT NOT NULL,
    "availableUntil" TIMESTAMP(3),
    "photo" TEXT,
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Gamer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GamerLink" (
    "authorId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "reason" TEXT,

    CONSTRAINT "GamerLink_pkey" PRIMARY KEY ("authorId","targetId","kind")
);

-- CreateTable
CREATE TABLE "Meetup" (
    "id" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "guestId" TEXT,
    "title" TEXT NOT NULL,
    "tournament" BOOLEAN NOT NULL,
    "platform" TEXT NOT NULL,
    "starts" TIMESTAMP(3) NOT NULL,
    "ends" TIMESTAMP(3) NOT NULL,
    "rules" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Meetup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entry" (
    "gamerId" TEXT NOT NULL,
    "meetupId" TEXT NOT NULL,
    "score" INTEGER,

    CONSTRAINT "Entry_pkey" PRIMARY KEY ("meetupId","gamerId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Gamer_alias_key" ON "Gamer"("alias");

-- CreateIndex
CREATE UNIQUE INDEX "Gamer_gameId_key" ON "Gamer"("gameId");

-- CreateIndex
CREATE INDEX "Gamer_availableUntil_idx" ON "Gamer"("availableUntil");

-- CreateIndex
CREATE INDEX "GamerLink_targetId_kind_idx" ON "GamerLink"("targetId", "kind");

-- CreateIndex
CREATE INDEX "Meetup_ends_idx" ON "Meetup"("ends");

-- CreateIndex
CREATE INDEX "Meetup_hostId_idx" ON "Meetup"("hostId");

-- CreateIndex
CREATE INDEX "Meetup_guestId_idx" ON "Meetup"("guestId");

-- CreateIndex
CREATE INDEX "Entry_gamerId_idx" ON "Entry"("gamerId");

-- AddForeignKey
ALTER TABLE "GamerLink" ADD CONSTRAINT "GamerLink_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GamerLink" ADD CONSTRAINT "GamerLink_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meetup" ADD CONSTRAINT "Meetup_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meetup" ADD CONSTRAINT "Meetup_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_gamerId_fkey" FOREIGN KEY ("gamerId") REFERENCES "Gamer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_meetupId_fkey" FOREIGN KEY ("meetupId") REFERENCES "Meetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Gamer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GamerLink" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Meetup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Entry" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Gamer","GamerLink","Meetup","Entry" FROM PUBLIC;
DO $$ BEGIN
IF EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON "Gamer","GamerLink","Meetup","Entry" FROM anon; END IF;
IF EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON "Gamer","GamerLink","Meetup","Entry" FROM authenticated; END IF;
END $$;
