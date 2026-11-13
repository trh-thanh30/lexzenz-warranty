import type { ActivationCodeBatchCreationPolicy } from '@repo/shared';
import {
  MAX_ACTIVATION_CODES_PER_BATCH,
  MIN_ACTIVATION_CODES_PER_BATCH,
} from '@repo/shared/constants';

type QuantityPolicy = ActivationCodeBatchCreationPolicy;

export function getEffectiveActivationCodeBatchQuantityPolicy(
  policy: QuantityPolicy,
): ActivationCodeBatchCreationPolicy {
  const minBatchQuantity = Math.max(
    policy.minBatchQuantity,
    MIN_ACTIVATION_CODES_PER_BATCH,
  );
  const maxBatchQuantity = Math.min(
    policy.maxBatchQuantity,
    MAX_ACTIVATION_CODES_PER_BATCH,
  );
  return {
    defaultBatchQuantity: policy.defaultBatchQuantity,
    minBatchQuantity,
    maxBatchQuantity,
  };
}
