import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { DEFAULT_ACTIVATION_CODE_PREFIX } from '@repo/shared/constants';
import {
  isActivationCodePrefixValid,
  normalizeActivationCodePrefix,
} from '@repo/shared/utils';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RANDOM_LENGTH = 16;

@Injectable()
export class GenerateActivationCodeUseCase {
  execute(prefix = DEFAULT_ACTIVATION_CODE_PREFIX): string {
    const normalizedPrefix = normalizeActivationCodePrefix(prefix);
    if (!isActivationCodePrefixValid(normalizedPrefix)) {
      throw new RangeError('Invalid activation code prefix');
    }

    const bytes = randomBytes(RANDOM_LENGTH);
    let suffix = '';
    for (const byte of bytes) suffix += ALPHABET[byte % ALPHABET.length];
    return `${normalizedPrefix}-${suffix}`;
  }

  executeBatch(
    quantity: number,
    prefix = DEFAULT_ACTIVATION_CODE_PREFIX,
  ): string[] {
    const codes = new Set<string>();
    while (codes.size < quantity) codes.add(this.execute(prefix));
    return [...codes];
  }
}
