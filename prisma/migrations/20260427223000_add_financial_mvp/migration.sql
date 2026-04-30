CREATE TYPE "FinancialAccountType" AS ENUM (
  'CHECKING',
  'SAVINGS',
  'CASH',
  'DIGITAL_WALLET',
  'INVESTMENT'
);

CREATE TYPE "FinancialCategoryType" AS ENUM ('INCOME', 'EXPENSE');

CREATE TYPE "FinancialEntryDirection" AS ENUM ('INCOME', 'EXPENSE');

CREATE TYPE "FinancialEntryStatus" AS ENUM ('PLANNED', 'REALIZED', 'CANCELED');

CREATE TABLE "financial_accounts" (
  "id" TEXT PRIMARY KEY,
  "user_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" "FinancialAccountType" NOT NULL,
  "institution" TEXT,
  "initial_balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "color" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "financial_categories" (
  "id" TEXT PRIMARY KEY,
  "user_id" TEXT,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL,
  "type" "FinancialCategoryType" NOT NULL,
  "icon" TEXT,
  "color" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_system" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "financial_entries" (
  "id" TEXT PRIMARY KEY,
  "user_id" TEXT NOT NULL,
  "direction" "FinancialEntryDirection" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "amount" DECIMAL(14,2) NOT NULL,
  "transaction_date" TIMESTAMP(3) NOT NULL,
  "competency_date" TIMESTAMP(3) NOT NULL,
  "status" "FinancialEntryStatus" NOT NULL DEFAULT 'REALIZED',
  "account_id" TEXT NOT NULL,
  "category_id" TEXT NOT NULL,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);

CREATE INDEX "financial_accounts_user_id_is_active_idx"
  ON "financial_accounts"("user_id", "is_active");

CREATE INDEX "financial_categories_user_id_type_is_active_idx"
  ON "financial_categories"("user_id", "type", "is_active");

CREATE INDEX "financial_entries_user_id_transaction_date_idx"
  ON "financial_entries"("user_id", "transaction_date");

CREATE INDEX "financial_entries_user_id_competency_date_idx"
  ON "financial_entries"("user_id", "competency_date");

CREATE INDEX "financial_entries_account_id_idx"
  ON "financial_entries"("account_id");

CREATE INDEX "financial_entries_category_id_idx"
  ON "financial_entries"("category_id");

ALTER TABLE "financial_accounts"
  ADD CONSTRAINT "financial_accounts_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "financial_categories"
  ADD CONSTRAINT "financial_categories_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "financial_entries"
  ADD CONSTRAINT "financial_entries_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "financial_entries"
  ADD CONSTRAINT "financial_entries_account_id_fkey"
  FOREIGN KEY ("account_id") REFERENCES "financial_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "financial_entries"
  ADD CONSTRAINT "financial_entries_category_id_fkey"
  FOREIGN KEY ("category_id") REFERENCES "financial_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
