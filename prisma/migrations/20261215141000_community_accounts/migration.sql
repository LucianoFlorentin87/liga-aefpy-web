ALTER TABLE "Gamer"
 ADD COLUMN "fanId" TEXT REFERENCES "fan_users"("id") ON UPDATE CASCADE ON DELETE CASCADE,
 ADD COLUMN "staffId" TEXT REFERENCES "users"("id") ON UPDATE CASCADE ON DELETE CASCADE;
UPDATE "Gamer" SET "fanId"=substring(id from 5) WHERE id LIKE 'fan:%';
UPDATE "Gamer" SET "staffId"=substring(id from 7) WHERE id LIKE 'staff:%';
CREATE UNIQUE INDEX "Gamer_fanId_key" ON "Gamer"("fanId");
CREATE UNIQUE INDEX "Gamer_staffId_key" ON "Gamer"("staffId");
ALTER TABLE "Gamer" ADD CONSTRAINT "community_owner" CHECK (
 ("fanId" IS NOT NULL AND "staffId" IS NULL AND id='fan:'||"fanId") OR
 ("staffId" IS NOT NULL AND "fanId" IS NULL AND id='staff:'||"staffId")
);
