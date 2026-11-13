ALTER TABLE "activation_code_batch"
ADD COLUMN "code_revision" INTEGER NOT NULL DEFAULT 1;

CREATE TABLE "activation_code_prefix_change" (
  "id" UUID NOT NULL,
  "batch_id" UUID NOT NULL,
  "from_prefix" VARCHAR(8) NOT NULL,
  "to_prefix" VARCHAR(8) NOT NULL,
  "changed_by_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "activation_code_prefix_change_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "activation_code_prefix_change_from_prefix_check" CHECK ("from_prefix" ~ '^[A-Z0-9]{2,8}$'),
  CONSTRAINT "activation_code_prefix_change_to_prefix_check" CHECK ("to_prefix" ~ '^[A-Z0-9]{2,8}$')
);

CREATE TABLE "activation_code_alias" (
  "id" UUID NOT NULL,
  "activation_code_id" UUID NOT NULL,
  "prefix_change_id" UUID NOT NULL,
  "code_hash" TEXT NOT NULL,
  "code_ciphertext" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "activation_code_alias_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "activation_code_alias_code_hash_key"
ON "activation_code_alias"("code_hash");

CREATE INDEX "activation_code_prefix_change_batch_id_created_at_idx"
ON "activation_code_prefix_change"("batch_id", "created_at");

CREATE INDEX "activation_code_prefix_change_changed_by_id_idx"
ON "activation_code_prefix_change"("changed_by_id");

CREATE INDEX "activation_code_alias_activation_code_id_idx"
ON "activation_code_alias"("activation_code_id");

CREATE INDEX "activation_code_alias_prefix_change_id_idx"
ON "activation_code_alias"("prefix_change_id");

ALTER TABLE "activation_code_prefix_change"
ADD CONSTRAINT "activation_code_prefix_change_batch_id_fkey"
FOREIGN KEY ("batch_id") REFERENCES "activation_code_batch"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "activation_code_prefix_change"
ADD CONSTRAINT "activation_code_prefix_change_changed_by_id_fkey"
FOREIGN KEY ("changed_by_id") REFERENCES "user"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "activation_code_alias"
ADD CONSTRAINT "activation_code_alias_activation_code_id_fkey"
FOREIGN KEY ("activation_code_id") REFERENCES "activation_code"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "activation_code_alias"
ADD CONSTRAINT "activation_code_alias_prefix_change_id_fkey"
FOREIGN KEY ("prefix_change_id") REFERENCES "activation_code_prefix_change"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
