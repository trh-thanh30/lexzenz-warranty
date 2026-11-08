import type { ActivationQrLabelForegroundColor } from "../types/activation-code-print-job.types.ts";

export const MIN_ACTIVATION_QR_CONTRAST_RATIO = 4.5;

const SIX_DIGIT_HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/i;

export function normalizeActivationQrForegroundColor(
  value: string,
): ActivationQrLabelForegroundColor {
  return value.trim().toUpperCase() as ActivationQrLabelForegroundColor;
}

export function isActivationQrForegroundColorValid(
  value: unknown,
): value is ActivationQrLabelForegroundColor {
  if (typeof value !== "string" || !SIX_DIGIT_HEX_COLOR_PATTERN.test(value)) {
    return false;
  }

  return (
    getContrastRatioAgainstWhite(value) >= MIN_ACTIVATION_QR_CONTRAST_RATIO
  );
}

export function getContrastRatioAgainstWhite(value: string) {
  const normalized = normalizeActivationQrForegroundColor(value);
  const channels = [1, 3, 5].map((offset) =>
    Number.parseInt(normalized.slice(offset, offset + 2), 16),
  );
  const relativeLuminance = channels.reduce(
    (sum, channel, index) =>
      sum + toLinearSrgb(channel / 255) * [0.2126, 0.7152, 0.0722][index]!,
    0,
  );

  return 1.05 / (relativeLuminance + 0.05);
}

function toLinearSrgb(value: number) {
  return value <= 0.04045
    ? value / 12.92
    : Math.pow((value + 0.055) / 1.055, 2.4);
}
