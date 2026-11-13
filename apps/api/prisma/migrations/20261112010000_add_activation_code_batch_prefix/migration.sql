ALTER TABLE "activation_code_batch"
ADD COLUMN "code_prefix" VARCHAR(8) NOT NULL DEFAULT 'SP';

ALTER TABLE "activation_code_batch"
ADD CONSTRAINT "activation_code_batch_code_prefix_check"
CHECK ("code_prefix" ~ '^[A-Z0-9]{2,8}$');
