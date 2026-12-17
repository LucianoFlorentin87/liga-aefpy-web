CREATE TABLE "account_profiles" (
  "userId" TEXT PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "avatar" TEXT,
  "phone" TEXT,
  "city" TEXT,
  "bio" TEXT
);
ALTER TABLE "account_profiles" ENABLE ROW LEVEL SECURITY;
