import {
  MAX_ACTIVATION_CODE_PREFIX_LENGTH,
  MIN_ACTIVATION_CODE_PREFIX_LENGTH,
} from "../constants/activation-code-batches.ts";

export const ACTIVATION_CODE_MIN_LENGTH = 6;
export const ACTIVATION_CODE_MAX_LENGTH = 120;
export const ACTIVATION_CODE_PATTERN = /^[A-Z0-9-]+$/;
export const ACTIVATION_CODE_PREFIX_PATTERN = /^[A-Z0-9]+$/;

export function normalizeActivationCode(value: string) {
  return value.trim().toUpperCase();
}

export function isActivationCodeFormatValid(value: string) {
  const normalized = normalizeActivationCode(value);

  return (
    normalized.length >= ACTIVATION_CODE_MIN_LENGTH &&
    normalized.length <= ACTIVATION_CODE_MAX_LENGTH &&
    ACTIVATION_CODE_PATTERN.test(normalized)
  );
}

export function normalizeActivationCodePrefix(value: string) {
  return value.trim().toUpperCase();
}

export function isActivationCodePrefixValid(value: string) {
  const normalized = normalizeActivationCodePrefix(value);

  return (
    normalized.length >= MIN_ACTIVATION_CODE_PREFIX_LENGTH &&
    normalized.length <= MAX_ACTIVATION_CODE_PREFIX_LENGTH &&
    ACTIVATION_CODE_PREFIX_PATTERN.test(normalized)
  );
}
