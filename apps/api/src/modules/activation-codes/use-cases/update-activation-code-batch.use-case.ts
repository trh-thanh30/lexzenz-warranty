import { BadRequestError, NotFoundError } from '@/common/response';
import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';
import { Injectable } from '@nestjs/common';
import {
  isActivationCodePrefixValid,
  normalizeActivationCodePrefix,
} from '@repo/shared/utils';

@Injectable()
export class UpdateActivationCodeBatchUseCase {
  constructor(private readonly repository: ActivationCodeBatchesRepository) {}

  async execute(
    id: string,
    input: { batchName: string; changedById: string; prefix?: string },
  ) {
    const batchName = input.batchName.trim();
    const prefix = input.prefix
      ? normalizeActivationCodePrefix(input.prefix)
      : undefined;
    if (prefix && !isActivationCodePrefixValid(prefix)) {
      throw new BadRequestError(
        'Activation code prefix must contain 2 to 8 uppercase letters or numbers',
        'ACTIVATION_CODE_PREFIX_INVALID',
      );
    }

    const result = await this.repository.updateBatch({
      batchId: id,
      batchName,
      changedById: input.changedById,
      prefix,
    });
    if (result.kind === 'NOT_FOUND') {
      throw new NotFoundError('Activation code batch');
    }
    if (result.kind === 'PREFIX_CONFLICT') {
      throw new BadRequestError(
        'The requested activation code prefix conflicts with an existing current or historical code',
        'ACTIVATION_CODE_PREFIX_CONFLICT',
      );
    }
    return {
      id: result.batch.id,
      batchCode: result.batch.batch_code,
      batchName: result.batch.batch_name,
      prefix: result.batch.code_prefix,
      prefixChange: result.prefixChange
        ? {
            id: result.prefixChange.id,
            fromPrefix: result.prefixChange.from_prefix,
            toPrefix: result.prefixChange.to_prefix,
            changedAt: result.prefixChange.created_at,
          }
        : null,
    };
  }
}
