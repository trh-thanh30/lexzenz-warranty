ALTER TYPE "permission_key"
ADD VALUE 'ACTIVATION_CODE_BATCH_DELETE';

ALTER TABLE "activation_code_batch"
ADD COLUMN "deleted_at" TIMESTAMP(3),
ADD COLUMN "deleted_by_id" UUID;

CREATE INDEX "activation_code_batch_deleted_at_idx"
ON "activation_code_batch"("deleted_at");

CREATE INDEX "activation_code_batch_deleted_by_id_idx"
ON "activation_code_batch"("deleted_by_id");

ALTER TABLE "activation_code_batch"
ADD CONSTRAINT "activation_code_batch_deleted_by_id_fkey"
FOREIGN KEY ("deleted_by_id") REFERENCES "user"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
