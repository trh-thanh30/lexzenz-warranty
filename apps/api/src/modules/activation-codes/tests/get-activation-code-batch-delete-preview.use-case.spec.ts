import { GetActivationCodeBatchDeletePreviewUseCase } from '@/modules/activation-codes/use-cases/get-activation-code-batch-delete-preview.use-case';

describe('GetActivationCodeBatchDeletePreviewUseCase', () => {
  it('returns the delete impact', async () => {
    const preview = {
      batchId: 'batch-id',
      availableCount: 0,
      revocableCount: 0,
      protectedAvailableCount: 0,
      pendingApprovalCount: 0,
      runningPrintJobCount: 0,
      activatedCount: 3,
      canDelete: true,
    };
    const repository = {
      getDeletePreview: jest.fn().mockResolvedValue(preview),
    };

    await expect(
      new GetActivationCodeBatchDeletePreviewUseCase(
        repository as never,
      ).execute('batch-id'),
    ).resolves.toEqual(preview);
  });

  it('reports a missing batch', async () => {
    const repository = { getDeletePreview: jest.fn().mockResolvedValue(null) };
    await expect(
      new GetActivationCodeBatchDeletePreviewUseCase(
        repository as never,
      ).execute('missing-id'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
