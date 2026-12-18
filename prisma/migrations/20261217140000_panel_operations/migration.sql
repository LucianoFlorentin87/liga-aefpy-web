ALTER TABLE players ADD COLUMN "gameId" TEXT;
CREATE TABLE "PanelEntry" (
 id TEXT PRIMARY KEY, "seasonId" TEXT NOT NULL REFERENCES seasons(id),
 "teamId" TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
 author TEXT NOT NULL, kind TEXT NOT NULL, subject TEXT NOT NULL,
 body TEXT NOT NULL, evidence TEXT, state TEXT NOT NULL DEFAULT 'Pendiente',
 answer TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PanelEntry_seasonId_teamId_createdAt_idx" ON "PanelEntry"("seasonId","teamId","createdAt");
CREATE UNIQUE INDEX one_pending_score ON "PanelEntry"("teamId",subject) WHERE kind='Resultado' AND state='Pendiente';
ALTER TABLE "PanelEntry" ENABLE ROW LEVEL SECURITY;
