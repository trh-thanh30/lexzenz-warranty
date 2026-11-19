import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';

describe('ActivationCodeBatchesRepository.softDeleteBatch', () => {
  it('revokes eligible codes and deletes the batch in one transaction', async () => {
    const tx = {
      activationCodeBatch: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'batch-id',
          deleted_at: null,
        }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      activationCode: {
        count: jest.fn().mockResolvedValueOnce(3).mockResolvedValueOnce(0),
        updateMany: jest.fn().mockResolvedValue({ count: 3 }),
      },
      activationCodePrintJob: {
        count: jest.fn().mockResolvedValue(0),
      },
    };
    const prisma = {
      $transaction: jest.fn((callback) => callback(tx)),
    };
    const repository = new ActivationCodeBatchesRepository(
      prisma as never,
      {} as never,
    );

    const result = await repository.softDeleteBatch({
      batchId: 'batch-id',
      deletedById: 'user-id',
    });

    expect(result).toMatchObject({
      kind: 'DELETED',
      batchId: 'batch-id',
      deletedById: 'user-id',
      revokedCount: 3,
    });
    expect(tx.activationCode.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          product_id: null,
          status: 'REVOKED',
        }),
      }),
    );
    expect(tx.activationCodeBatch.updateMany).toHaveBeenCalledTimes(1);
  });

  it('does not revoke or delete when a protected code remains', async () => {
    const tx = {
      activationCodeBatch: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'batch-id',
          deleted_at: null,
        }),
        updateMany: jest.fn(),
      },
      activationCode: {
        count: jest.fn().mockResolvedValueOnce(3).mockResolvedValueOnce(1),
        updateMany: jest.fn(),
      },
      activationCodePrintJob: {
        count: jest.fn().mockResolvedValue(0),
      },
    };
    const prisma = {
      $transaction: jest.fn((callback) => callback(tx)),
    };
    const repository = new ActivationCodeBatchesRepository(
      prisma as never,
      {} as never,
    );

    await expect(
      repository.softDeleteBatch({
        batchId: 'batch-id',
        deletedById: 'user-id',
      }),
    ).resolves.toMatchObject({
      kind: 'BLOCKED',
      protectedAvailableCount: 1,
    });
    expect(tx.activationCode.updateMany).not.toHaveBeenCalled();
    expect(tx.activationCodeBatch.updateMany).not.toHaveBeenCalled();
  });
});
