CREATE TYPE "activation_label_type" AS ENUM ('TEXT', 'QR');

ALTER TABLE "activation_code_print_job"
ADD COLUMN "label_type" "activation_label_type" NOT NULL DEFAULT 'TEXT';
