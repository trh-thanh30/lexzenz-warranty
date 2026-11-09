import type { ActivationCodeReportStatus } from "@repo/shared";

export const DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW = 2;
export const DEFAULT_ADMIN_THERMAL_LABEL_WIDTH_MM = 35;
export const DEFAULT_ADMIN_THERMAL_LABEL_HEIGHT_MM = 22;

export const ACTIVATION_CODE_BATCH_STATUSES = [
  "AVAILABLE",
  "PENDING_APPROVAL",
  "ACTIVATED",
  "EXPIRED",
  "REVOKED",
  "REPLACED",
] as const satisfies readonly ActivationCodeReportStatus[];
