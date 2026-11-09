import {
  ACTIVATION_LABEL_PRINT_MODES,
  ACTIVATION_LABEL_TYPES,
  ACTIVATION_QR_LABEL_STYLES,
} from "../constants/activation-label-layout.ts";

export type ActivationCodePrintJobStatus =
  | "QUEUED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export type ActivationLabelPrintMode =
  (typeof ACTIVATION_LABEL_PRINT_MODES)[number];

export type ActivationLabelType = (typeof ACTIVATION_LABEL_TYPES)[number];

export type ActivationQrLabelStyle =
  (typeof ACTIVATION_QR_LABEL_STYLES)[number];

export type ActivationQrLabelForegroundColor = `#${string}`;

export type ActivationQrLabelRenderOptions = {
  foregroundColor: ActivationQrLabelForegroundColor;
  qrSizeMm: number | null;
  qrStyle: ActivationQrLabelStyle;
  showActivationCode: boolean;
  showExpiryDate: boolean;
  showScanInstruction: boolean;
};

export type ActivationQrLabelRenderOptionsInput =
  Partial<ActivationQrLabelRenderOptions>;

export type ActivationLabelThermalLayout = {
  columnGapMm: number;
  labelsPerRow: number;
};

export type ActivationCodePrintJob = {
  id: string;
  batch_id: string;
  requested_by_id: string;
  idempotency_key: string;
  status: ActivationCodePrintJobStatus;
  progress_percent: number;
  column_gap_mm: number;
  from_index: number;
  to_index: number;
  label_width_mm: number;
  label_height_mm: number;
  labels_per_row: number;
  print_mode: ActivationLabelPrintMode;
  label_type: ActivationLabelType;
  template_version: number;
  render_options: ActivationQrLabelRenderOptions;
  bull_job_id: string | null;
  storage_key: string | null;
  filename: string | null;
  error_message: string | null;
  attempts: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type RequestActivationCodePrintJobQuery = {
  columnGapMm?: number;
  from?: number;
  labelHeightMm?: number;
  labelWidthMm?: number;
  labelsPerRow?: number;
  labelType?: ActivationLabelType;
  printMode?: ActivationLabelPrintMode;
  to?: number;
};

export type RequestActivationCodePrintJobBody = {
  renderOptions?: ActivationQrLabelRenderOptionsInput;
};
