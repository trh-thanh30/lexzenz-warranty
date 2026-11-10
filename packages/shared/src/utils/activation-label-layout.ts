import {
  ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM,
  ACTIVATION_LABEL_PRINTABLE_WIDTH_MM,
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
  MAX_ACTIVATION_LABEL_COLUMN_GAP_MM,
  MAX_ACTIVATION_LABELS_PER_ROW,
  MIN_ACTIVATION_LABEL_HEIGHT_MM,
  MIN_ACTIVATION_LABEL_WIDTH_MM,
  MIN_ACTIVATION_QR_SIZE_MM,
} from "../constants/activation-label-layout.ts";

export type ActivationLabelSize = {
  labelHeightMm: number;
  labelWidthMm: number;
};

export type ActivationLabelThermalLayoutInput = {
  columnGapMm: number;
  labelWidthMm: number;
  labelsPerRow: number;
};

export type ActivationLabelLayout = ActivationLabelSize & {
  columns: number;
  labelsPerPage: number;
  rows: number;
  sheetHeightMm: number;
  sheetWidthMm: number;
};

export type ActivationLabelContentLayout = ActivationLabelLayout & {
  contentGapMm: number;
  horizontalPaddingMm: number;
  innerHeightMm: number;
  innerWidthMm: number;
  qrCopyWidthMm: number;
  qrSizeMm: number;
  verticalPaddingMm: number;
};

export type ActivationQrContentOptions = {
  hasCopy?: boolean;
  horizontalPaddingMm?: number;
  qrSizeMm?: number | null;
};

export function resolveActivationLabelLayout(
  size: Partial<ActivationLabelSize> = {},
): ActivationLabelLayout {
  const labelHeightMm =
    size.labelHeightMm ?? DEFAULT_ACTIVATION_LABEL_HEIGHT_MM;
  const labelWidthMm = size.labelWidthMm ?? DEFAULT_ACTIVATION_LABEL_WIDTH_MM;
  const columns = Math.floor(
    ACTIVATION_LABEL_PRINTABLE_WIDTH_MM / labelWidthMm + Number.EPSILON,
  );
  const rows = Math.floor(
    ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM / labelHeightMm + Number.EPSILON,
  );

  return {
    columns,
    labelHeightMm,
    labelWidthMm,
    labelsPerPage: columns * rows,
    rows,
    sheetHeightMm: roundMillimeters(rows * labelHeightMm),
    sheetWidthMm: roundMillimeters(columns * labelWidthMm),
  };
}

export function isActivationLabelSizeValid(size: ActivationLabelSize) {
  return (
    Number.isFinite(size.labelWidthMm) &&
    size.labelWidthMm >= MIN_ACTIVATION_LABEL_WIDTH_MM &&
    size.labelWidthMm <= ACTIVATION_LABEL_PRINTABLE_WIDTH_MM &&
    Number.isFinite(size.labelHeightMm) &&
    size.labelHeightMm >= MIN_ACTIVATION_LABEL_HEIGHT_MM &&
    size.labelHeightMm <= ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM
  );
}

export function resolveActivationLabelThermalRowWidth({
  columnGapMm,
  labelWidthMm,
  labelsPerRow,
}: ActivationLabelThermalLayoutInput) {
  return roundMillimeters(
    labelWidthMm * labelsPerRow + columnGapMm * (labelsPerRow - 1),
  );
}

export function isActivationLabelThermalLayoutValid(
  input: ActivationLabelThermalLayoutInput,
) {
  if (
    !Number.isInteger(input.labelsPerRow) ||
    input.labelsPerRow < DEFAULT_ACTIVATION_LABELS_PER_ROW ||
    input.labelsPerRow > MAX_ACTIVATION_LABELS_PER_ROW ||
    !Number.isFinite(input.columnGapMm) ||
    input.columnGapMm < DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM ||
    input.columnGapMm > MAX_ACTIVATION_LABEL_COLUMN_GAP_MM
  ) {
    return false;
  }

  if (
    input.labelsPerRow === DEFAULT_ACTIVATION_LABELS_PER_ROW &&
    input.columnGapMm !== DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM
  ) {
    return false;
  }

  return (
    resolveActivationLabelThermalRowWidth(input) <=
    ACTIVATION_LABEL_PRINTABLE_WIDTH_MM
  );
}

export function resolveActivationLabelContentLayout(
  size: Partial<ActivationLabelSize> = {},
  options: ActivationQrContentOptions = {},
): ActivationLabelContentLayout {
  const layout = resolveActivationLabelLayout(size);
  const horizontalPaddingMm = roundToTenths(
    options.horizontalPaddingMm ?? Math.min(3, layout.labelWidthMm * 0.07),
  );
  const verticalPaddingMm = roundToTenths(
    Math.min(2, layout.labelHeightMm * 0.12),
  );
  const innerWidthMm = roundToTenths(
    layout.labelWidthMm - horizontalPaddingMm * 2,
  );
  const innerHeightMm = roundToTenths(
    layout.labelHeightMm - verticalPaddingMm * 2,
  );
  const automaticQrSizeMm = roundToTenths(
    Math.min(11, innerHeightMm, innerWidthMm * 0.35),
  );
  const contentGapMm = roundToTenths(Math.min(0.8, innerWidthMm * 0.04));
  const qrSizeMm = options.qrSizeMm ?? automaticQrSizeMm;

  return {
    ...layout,
    contentGapMm,
    horizontalPaddingMm,
    innerHeightMm,
    innerWidthMm,
    qrCopyWidthMm: roundToTenths(innerWidthMm - qrSizeMm - contentGapMm),
    qrSizeMm,
    verticalPaddingMm,
  };
}

export function resolveActivationQrSizeRange(
  size: ActivationLabelSize,
  hasCopy = true,
  horizontalPaddingMm?: number,
) {
  const layout = resolveActivationLabelContentLayout(size, {
    hasCopy,
    horizontalPaddingMm,
  });
  const max = roundToTenths(
    Math.min(
      layout.innerHeightMm,
      hasCopy
        ? layout.innerWidthMm - layout.contentGapMm - 12
        : layout.innerWidthMm,
    ),
  );

  return {
    automatic: resolveActivationLabelContentLayout(size, {
      horizontalPaddingMm,
    }).qrSizeMm,
    max,
    min: MIN_ACTIVATION_QR_SIZE_MM,
  };
}

export function isActivationQrSizeValid(
  qrSizeMm: number | null,
  size: ActivationLabelSize,
  hasCopy = true,
  horizontalPaddingMm?: number,
) {
  if (qrSizeMm === null) return true;
  const range = resolveActivationQrSizeRange(
    size,
    hasCopy,
    horizontalPaddingMm,
  );
  return (
    Number.isFinite(qrSizeMm) && qrSizeMm >= range.min && qrSizeMm <= range.max
  );
}

function roundMillimeters(value: number) {
  return Math.round(value * 1000) / 1000;
}

function roundToTenths(value: number) {
  return Math.round(value * 10) / 10;
}
