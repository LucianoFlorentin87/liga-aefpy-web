ALTER TABLE "GameMessage" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "GameMessage" FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN
    REVOKE ALL ON "GameMessage" FROM anon;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') THEN
    REVOKE ALL ON "GameMessage" FROM authenticated;
  END IF;
END $$;
CREATE INDEX "GameMessage_senderId_idx" ON "GameMessage"("senderId");
