ALTER TABLE "activation_code_print_job"
ADD COLUMN "labels_per_row" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "column_gap_mm" DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE "activation_code_print_job"
ADD CONSTRAINT "activation_code_print_job_labels_per_row_check"
CHECK ("labels_per_row" BETWEEN 1 AND 2),
ADD CONSTRAINT "activation_code_print_job_column_gap_mm_check"
CHECK ("column_gap_mm" BETWEEN 0 AND 20),
ADD CONSTRAINT "activation_code_print_job_a4_thermal_layout_check"
CHECK (
  "print_mode" = 'THERMAL_ROLL'
  OR ("labels_per_row" = 1 AND "column_gap_mm" = 0)
),
ADD CONSTRAINT "activation_code_print_job_thermal_row_width_check"
CHECK (
  "print_mode" <> 'THERMAL_ROLL'
  OR (
    "label_width_mm" * "labels_per_row"
    + "column_gap_mm" * ("labels_per_row" - 1)
  ) <= 182.8
);
