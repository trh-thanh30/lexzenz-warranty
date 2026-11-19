import { SoftDeleteActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/soft-delete-activation-code-batch.use-case';

describe('SoftDeleteActivationCodeBatchUseCase', () => {
  it('soft deletes an eligible batch', async () => {
    const deletedAt = new Date('2026-11-19T00:00:00.000Z');
    const repository = {
      softDeleteBatch: jest.fn().mockResolvedValue({
        kind: 'DELETED',
        batchId: 'batch-id',
        deletedAt,
        deletedById: 'user-id',
        revokedCount: 12,
      }),
    };

    await expect(
      new SoftDeleteActivationCodeBatchUseCase(repository as never).execute(
        'batch-id',
        'user-id',
      ),
    ).resolves.toEqual({
      batchId: 'batch-id',
      deletedAt,
      deletedById: 'user-id',
      revokedCount: 12,
    });
  });

  it.each([
    ['protectedAvailableCount', 'ACTIVATION_CODE_BATCH_DELETE_PROTECTED_CODES'],
    ['pendingApprovalCount', 'ACTIVATION_CODE_BATCH_DELETE_PENDING_REQUESTS'],
    ['runningPrintJobCount', 'ACTIVATION_CODE_BATCH_DELETE_PRINT_IN_PROGRESS'],
  ] as const)('blocks deletion for %s', async (field, code) => {
    const repository = {
      softDeleteBatch: jest.fn().mockResolvedValue({
        kind: 'BLOCKED',
        protectedAvailableCount: 0,
        pendingApprovalCount: 0,
        runningPrintJobCount: 0,
        [field]: 1,
      }),
    };

    await expect(
      new SoftDeleteActivationCodeBatchUseCase(repository as never).execute(
        'batch-id',
        'user-id',
      ),
    ).rejects.toMatchObject({ code });
  });
});
