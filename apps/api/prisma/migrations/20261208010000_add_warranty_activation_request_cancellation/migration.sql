ALTER TYPE "permission_key" ADD VALUE 'WARRANTY_ACTIVATION_REQUEST_CANCEL';
ALTER TYPE "permission_key" ADD VALUE 'WARRANTY_ACTIVATION_REQUEST_DELETE';
ALTER TYPE "permission_key" ADD VALUE 'WARRANTY_ACTIVATION_REQUEST_RESTORE';

ALTER TABLE "warranty_activation_request"
ADD COLUMN "cancelled_at" TIMESTAMP(3),
ADD COLUMN "cancelled_by_id" UUID,
ADD COLUMN "cancel_reason" TEXT,
ADD COLUMN "deleted_at" TIMESTAMP(3),
ADD COLUMN "deleted_by_id" UUID,
ADD COLUMN "delete_reason" TEXT;

CREATE INDEX "warranty_activation_request_cancelled_at_idx"
ON "warranty_activation_request"("cancelled_at");

CREATE INDEX "warranty_activation_request_cancelled_by_id_idx"
ON "warranty_activation_request"("cancelled_by_id");

CREATE INDEX "warranty_activation_request_deleted_at_idx"
ON "warranty_activation_request"("deleted_at");

CREATE INDEX "warranty_activation_request_deleted_by_id_idx"
ON "warranty_activation_request"("deleted_by_id");

ALTER TABLE "warranty_activation_request"
ADD CONSTRAINT "warranty_activation_request_cancelled_by_id_fkey"
FOREIGN KEY ("cancelled_by_id") REFERENCES "user"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "warranty_activation_request"
ADD CONSTRAINT "warranty_activation_request_deleted_by_id_fkey"
FOREIGN KEY ("deleted_by_id") REFERENCES "user"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
