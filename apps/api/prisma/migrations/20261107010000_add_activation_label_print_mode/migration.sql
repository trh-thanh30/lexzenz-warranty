CREATE TYPE "activation_code_print_mode" AS ENUM ('A4_SHEET', 'THERMAL_ROLL');

ALTER TABLE "activation_code_print_job"
ADD COLUMN "print_mode" "activation_code_print_mode" NOT NULL DEFAULT 'A4_SHEET';
