import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';

describe('ActivationCodeBatchesRepository prefix changes', () => {
  const crypto = {
    decrypt: jest.fn((value: string) => value.replace('encrypted:', '')),
    encrypt: jest.fn((value: string) => `encrypted:${value}`),
    hash: jest.fn((value: string) => `hash:${value}`),
  };

  beforeEach(() => jest.clearAllMocks());

  it('stores old codes as aliases and only replaces their prefix', async () => {
    const tx = {
      activationCodeBatch: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'batch-id',
          batch_code: 'ACB-001',
          batch_name: 'Lô cũ',
          code_prefix: 'SP',
          codes: [
            {
              id: '00000000-0000-0000-0000-000000000001',
              code_hash: 'hash:SP-ABC123',
              code_ciphertext: 'encrypted:SP-ABC123',
            },
          ],
        }),
        update: jest.fn().mockResolvedValue({
          id: 'batch-id',
          batch_code: 'ACB-001',
          batch_name: 'Lô mới',
          code_prefix: 'FJK',
        }),
      },
      activationCode: { count: jest.fn().mockResolvedValue(0) },
      activationCodeAlias: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      activationCodePrefixChange: {
        create: jest.fn().mockResolvedValue({
          id: 'change-id',
          from_prefix: 'SP',
          to_prefix: 'FJK',
          created_at: new Date('2026-11-12T00:00:00.000Z'),
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(1),
    };
    const repository = new ActivationCodeBatchesRepository(
      {
        $transaction: (operation: (client: typeof tx) => Promise<unknown>) =>
          operation(tx),
      } as never,
      crypto as never,
    );

    await expect(
      repository.updateBatch({
        batchId: 'batch-id',
        batchName: 'Lô mới',
        changedById: 'admin-id',
        prefix: 'FJK',
      }),
    ).resolves.toMatchObject({ kind: 'UPDATED' });

    expect(crypto.hash).toHaveBeenCalledWith('FJK-ABC123');
    expect(tx.activationCodeBatch.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'batch-id', deleted_at: null },
      }),
    );
    expect(crypto.encrypt).toHaveBeenCalledWith('FJK-ABC123');
    expect(tx.activationCodeAlias.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          activation_code_id: '00000000-0000-0000-0000-000000000001',
          code_hash: 'hash:SP-ABC123',
          code_ciphertext: 'encrypted:SP-ABC123',
          prefix_change_id: 'change-id',
        }),
      ],
    });
    expect(tx.activationCodeBatch.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          batch_name: 'Lô mới',
          code_prefix: 'FJK',
          code_revision: { increment: 1 },
        }),
      }),
    );
  });

  it('resolves an old code through its alias', async () => {
    const activationCode = { id: 'code-id', batch: { id: 'batch-id' } };
    const repository = new ActivationCodeBatchesRepository(
      {
        activationCode: { findUnique: jest.fn().mockResolvedValue(null) },
        activationCodeAlias: {
          findUnique: jest
            .fn()
            .mockResolvedValue({ activation_code: activationCode }),
        },
      } as never,
      crypto as never,
    );

    await expect(repository.findByHash('old-code-hash')).resolves.toBe(
      activationCode,
    );
  });
});
