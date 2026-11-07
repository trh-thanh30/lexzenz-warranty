ALTER TABLE "activation_code_print_job"
ADD COLUMN "template_version" INTEGER NOT NULL DEFAULT 1;

-- Preserve the version already encoded in jobs created before this column
-- existed. Pre-versioned jobs intentionally remain version 1.
UPDATE "activation_code_print_job"
SET "template_version" = substring(
  "idempotency_key" FROM '^activation-labels-v([0-9]+)-'
)::INTEGER
WHERE "idempotency_key" ~ '^activation-labels-v[0-9]+-';
