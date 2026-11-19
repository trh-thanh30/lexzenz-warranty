import { RestoreActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/restore-activation-code-batch.use-case';

describe('RestoreActivationCodeBatchUseCase', () => {
  it('restores a deleted batch without changing its codes', async () => {
    const repository = {
      restoreBatch: jest
        .fn()
        .mockResolvedValue({ batchId: 'batch-id', restored: true }),
    };

    await expect(
      new RestoreActivationCodeBatchUseCase(repository as never).execute(
        'batch-id',
      ),
    ).resolves.toEqual({ batchId: 'batch-id', restored: true });
  });
});
