import { ConflictError, NotFoundError } from '@/common/response';
import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SoftDeleteActivationCodeBatchUseCase {
  constructor(private readonly repository: ActivationCodeBatchesRepository) {}

  async execute(batchId: string, deletedById: string) {
    const result = await this.repository.softDeleteBatch({
      batchId,
      deletedById,
    });
    if (result.kind === 'NOT_FOUND') {
      throw new NotFoundError('Activation code batch');
    }
    if (result.kind === 'ALREADY_DELETED') {
      throw new ConflictError(
        'Activation code batch is already deleted',
        'ACTIVATION_CODE_BATCH_ALREADY_DELETED',
      );
    }
    if (result.kind === 'CONFLICT') {
      throw new ConflictError(
        'Activation code batch changed while being deleted',
        'ACTIVATION_CODE_BATCH_DELETE_CONFLICT',
      );
    }
    if (result.kind === 'BLOCKED') {
      const code = result.protectedAvailableCount
        ? 'ACTIVATION_CODE_BATCH_DELETE_PROTECTED_CODES'
        : result.pendingApprovalCount
          ? 'ACTIVATION_CODE_BATCH_DELETE_PENDING_REQUESTS'
          : 'ACTIVATION_CODE_BATCH_DELETE_PRINT_IN_PROGRESS';
      throw new ConflictError(
        'Activation code batch cannot be deleted while it is still operational',
        code,
        result,
      );
    }
    return {
      batchId: result.batchId,
      deletedAt: result.deletedAt,
      deletedById: result.deletedById,
      revokedCount: result.revokedCount,
    };
  }
}
