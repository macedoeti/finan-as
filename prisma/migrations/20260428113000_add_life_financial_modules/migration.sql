CREATE TYPE "RecurrenceIntervalUnit" AS ENUM ('DAY', 'WEEK', 'MONTH', 'YEAR');
CREATE TYPE "RecurrenceEndMode" AS ENUM ('NEVER', 'UNTIL_DATE', 'AFTER_OCCURRENCES');
CREATE TYPE "AssetType" AS ENUM ('MOVABLE', 'REAL_ESTATE', 'VEHICLE', 'INVESTMENT', 'OTHER');
CREATE TYPE "FamilyRelationship" AS ENUM ('CHILD', 'SPOUSE', 'PARENT', 'SIBLING', 'DEPENDENT', 'OTHER');

CREATE TABLE "financial_recurrences" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "direction" "FinancialEntryDirection" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "amount" DECIMAL(14,2) NOT NULL,
  "start_date" TIMESTAMP(3) NOT NULL,
  "interval_value" INTEGER NOT NULL DEFAULT 1,
  "interval_unit" "RecurrenceIntervalUnit" NOT NULL,
  "end_mode" "RecurrenceEndMode" NOT NULL DEFAULT 'NEVER',
  "end_date" TIMESTAMP(3),
  "occurrence_limit" INTEGER,
  "generated_count" INTEGER NOT NULL DEFAULT 0,
  "next_occurrence_date" TIMESTAMP(3) NOT NULL,
  "status" "FinancialEntryStatus" NOT NULL DEFAULT 'PLANNED',
  "account_id" TEXT NOT NULL,
  "category_id" TEXT NOT NULL,
  "notes" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "financial_recurrences_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "assets" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" "AssetType" NOT NULL,
  "current_value" DECIMAL(14,2) NOT NULL,
  "acquisition_date" TIMESTAMP(3),
  "owner_name" TEXT,
  "notes" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "family_members" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "relationship" "FamilyRelationship" NOT NULL,
  "birth_date" TIMESTAMP(3),
  "is_dependent" BOOLEAN NOT NULL DEFAULT true,
  "estimated_monthly_cost" DECIMAL(14,2),
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "family_members_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "financial_entries"
ADD COLUMN "recurrence_id" TEXT,
ADD COLUMN "occurrence_index" INTEGER;

CREATE INDEX "financial_recurrences_user_id_is_active_next_occurrence_date_idx" ON "financial_recurrences"("user_id", "is_active", "next_occurrence_date");
CREATE INDEX "assets_user_id_type_is_active_idx" ON "assets"("user_id", "type", "is_active");
CREATE INDEX "family_members_user_id_relationship_is_dependent_idx" ON "family_members"("user_id", "relationship", "is_dependent");
CREATE INDEX "financial_entries_recurrence_id_transaction_date_idx" ON "financial_entries"("recurrence_id", "transaction_date");
CREATE UNIQUE INDEX "financial_entries_recurrence_id_occurrence_index_key" ON "financial_entries"("recurrence_id", "occurrence_index");

ALTER TABLE "financial_recurrences"
ADD CONSTRAINT "financial_recurrences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "financial_recurrences_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "financial_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "financial_recurrences_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "financial_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "assets"
ADD CONSTRAINT "assets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "family_members"
ADD CONSTRAINT "family_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "financial_entries"
ADD CONSTRAINT "financial_entries_recurrence_id_fkey" FOREIGN KEY ("recurrence_id") REFERENCES "financial_recurrences"("id") ON DELETE SET NULL ON UPDATE CASCADE;
