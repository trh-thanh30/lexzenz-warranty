import { BadRequestError } from '@/common/response';
import type {
  ActivationLabelPrintMode,
  ActivationQrLabelRenderOptions,
  ActivationQrLabelRenderOptionsInput,
} from '@repo/shared';
import {
  ACTIVATION_QR_LABEL_STYLES,
  DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
} from '@repo/shared/constants';
import {
  isActivationQrForegroundColorValid,
  normalizeActivationQrForegroundColor,
} from '@repo/shared/utils';
import { createHash } from 'node:crypto';

export function resolveActivationQrLabelRenderOptions(
  input: ActivationQrLabelRenderOptionsInput | undefined,
  printMode: ActivationLabelPrintMode,
): ActivationQrLabelRenderOptions {
  const options = {
    ...DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
    ...input,
  };
  const foregroundColor =
    typeof options.foregroundColor === 'string'
      ? normalizeActivationQrForegroundColor(options.foregroundColor)
      : options.foregroundColor;

  if (
    typeof options.showActivationCode !== 'boolean' ||
    typeof options.showExpiryDate !== 'boolean' ||
    typeof options.showScanInstruction !== 'boolean' ||
    !ACTIVATION_QR_LABEL_STYLES.includes(options.qrStyle) ||
    !isActivationQrForegroundColorValid(foregroundColor) ||
    (options.qrSizeMm !== null &&
      (typeof options.qrSizeMm !== 'number' ||
        !Number.isFinite(options.qrSizeMm)))
  ) {
    throw new BadRequestError(
      'Activation QR label render options are invalid',
      'ACTIVATION_QR_LABEL_RENDER_OPTIONS_INVALID',
    );
  }

  return {
    foregroundColor: printMode === 'THERMAL_ROLL' ? '#000000' : foregroundColor,
    qrSizeMm: options.qrSizeMm,
    qrStyle: options.qrStyle,
    showActivationCode: options.showActivationCode,
    showExpiryDate: options.showExpiryDate,
    showScanInstruction: options.showScanInstruction,
  };
}

export function resolveStoredActivationQrLabelRenderOptions(
  value: unknown,
  printMode: ActivationLabelPrintMode,
) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return resolveActivationQrLabelRenderOptions(undefined, printMode);
  }

  try {
    return resolveActivationQrLabelRenderOptions(value, printMode);
  } catch {
    return resolveActivationQrLabelRenderOptions(undefined, printMode);
  }
}

export function createActivationQrLabelRenderOptionsFingerprint(
  options: ActivationQrLabelRenderOptions,
) {
  const canonicalValue = [
    options.foregroundColor,
    options.qrStyle,
    options.qrSizeMm ?? 'AUTO',
    options.showActivationCode,
    options.showExpiryDate,
    options.showScanInstruction,
  ].join(':');

  return createHash('sha256').update(canonicalValue).digest('hex').slice(0, 12);
}
