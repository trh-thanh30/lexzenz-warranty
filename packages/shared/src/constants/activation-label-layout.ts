export const ACTIVATION_LABEL_PRINTABLE_WIDTH_MM = 182.8;
export const ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM = 270.4;
export const DEFAULT_ACTIVATION_LABEL_WIDTH_MM = 45.7;
export const DEFAULT_ACTIVATION_LABEL_HEIGHT_MM = 16.9;
export const MIN_ACTIVATION_LABEL_WIDTH_MM = 30;
export const MIN_ACTIVATION_LABEL_HEIGHT_MM = 12;
export const MIN_ACTIVATION_QR_SIZE_MM = 8;
export const DEFAULT_ACTIVATION_THERMAL_QR_SIZE_MM = 17.2;
export const DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM = 1;
export const DEFAULT_ACTIVATION_LABELS_PER_ROW = 1;
export const DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM = 0;
export const MAX_ACTIVATION_LABELS_PER_ROW = 2;
export const MAX_ACTIVATION_LABEL_COLUMN_GAP_MM = 20;

export const ACTIVATION_LABEL_PRINT_MODES = [
  "A4_SHEET",
  "THERMAL_ROLL",
] as const;

export const ACTIVATION_LABEL_TYPES = ["TEXT", "QR"] as const;

export const ACTIVATION_QR_LABEL_STYLES = ["SQUARE", "ROUNDED"] as const;

export const ACTIVATION_QR_LABEL_FOREGROUND_COLORS = [
  "#000000",
  "#1F2937",
  "#1D4ED8",
  "#B91C1C",
] as const;

export const DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS = {
  foregroundColor: "#000000",
  qrSizeMm: null,
  qrStyle: "SQUARE",
  showActivationCode: true,
  showExpiryDate: true,
  showScanInstruction: true,
} as const;
