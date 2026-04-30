CREATE TYPE "IncomeRange" AS ENUM (
  'UP_TO_1000',
  'FROM_1000_TO_5000',
  'FROM_5000_TO_10000',
  'FROM_10000_TO_20000',
  'ABOVE_20000'
);

ALTER TABLE "users"
  ADD COLUMN "birth_date" TIMESTAMP(3),
  ADD COLUMN "income_range" "IncomeRange";

ALTER TABLE "access_requests"
  ADD COLUMN "birth_date" TIMESTAMP(3),
  ADD COLUMN "income_range" "IncomeRange";

ALTER TABLE "family_members"
  ADD COLUMN "lives_with_user" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "pays_pension" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "pension_amount" DECIMAL(14,2),
  ADD COLUMN "pension_day" INTEGER,
  ADD COLUMN "pension_account_id" TEXT,
  ADD COLUMN "auto_create_pension_expense" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "pension_recurrence_id" TEXT;

CREATE UNIQUE INDEX "family_members_pension_recurrence_id_key"
  ON "family_members"("pension_recurrence_id");

ALTER TABLE "family_members"
  ADD CONSTRAINT "family_members_pension_account_id_fkey"
  FOREIGN KEY ("pension_account_id")
  REFERENCES "financial_accounts"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;

ALTER TABLE "family_members"
  ADD CONSTRAINT "family_members_pension_recurrence_id_fkey"
  FOREIGN KEY ("pension_recurrence_id")
  REFERENCES "financial_recurrences"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
