import { UpdateActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/update-activation-code-batch.use-case';

describe('UpdateActivationCodeBatchUseCase', () => {
  const repository = { updateBatch: jest.fn() };
  const useCase = new UpdateActivationCodeBatchUseCase(repository as never);

  beforeEach(() => jest.clearAllMocks());

  it('updates the batch name and accepts any valid prefix', async () => {
    repository.updateBatch.mockResolvedValue({
      kind: 'UPDATED',
      batch: {
        id: 'batch-id',
        batch_code: 'ACB-001',
        batch_name: 'Lô cảm biến',
        code_prefix: 'FJK1',
      },
      prefixChange: {
        id: 'change-id',
        from_prefix: 'SP',
        to_prefix: 'FJK1',
        created_at: new Date('2026-11-12T00:00:00.000Z'),
      },
    });

    await expect(
      useCase.execute('batch-id', {
        batchName: ' Lô cảm biến ',
        changedById: 'admin-id',
        prefix: ' fjk1 ',
      }),
    ).resolves.toMatchObject({
      batchName: 'Lô cảm biến',
      prefix: 'FJK1',
      prefixChange: { fromPrefix: 'SP', toPrefix: 'FJK1' },
    });

    expect(repository.updateBatch).toHaveBeenCalledWith({
      batchId: 'batch-id',
      batchName: 'Lô cảm biến',
      changedById: 'admin-id',
      prefix: 'FJK1',
    });
  });

  it('rejects an invalid prefix before updating data', async () => {
    await expect(
      useCase.execute('batch-id', {
        batchName: 'Lô cảm biến',
        changedById: 'admin-id',
        prefix: 'L-EX',
      }),
    ).rejects.toMatchObject({ code: 'ACTIVATION_CODE_PREFIX_INVALID' });
    expect(repository.updateBatch).not.toHaveBeenCalled();
  });

  it('reports collisions with an existing current or historical code', async () => {
    repository.updateBatch.mockResolvedValue({ kind: 'PREFIX_CONFLICT' });

    await expect(
      useCase.execute('batch-id', {
        batchName: 'Lô cảm biến',
        changedById: 'admin-id',
        prefix: 'LEX',
      }),
    ).rejects.toMatchObject({ code: 'ACTIVATION_CODE_PREFIX_CONFLICT' });
  });
});
