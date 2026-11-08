ALTER TABLE "activation_code_print_job"
ADD COLUMN "render_options" JSONB NOT NULL DEFAULT '{
  "foregroundColor": "#000000",
  "qrSizeMm": null,
  "qrStyle": "SQUARE",
  "showActivationCode": true,
  "showExpiryDate": true,
  "showScanInstruction": true
}'::jsonb;
