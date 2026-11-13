import { GetActivationCodeBatchCreationPolicyUseCase } from '@/modules/activation-codes/use-cases/get-activation-code-batch-creation-policy.use-case';

describe('GetActivationCodeBatchCreationPolicyUseCase', () => {
  it('returns the effective quantity policy used when creating a batch', async () => {
    const policyService = {
      get: jest.fn().mockResolvedValue({
        expiryMonths: 6,
        defaultBatchQuantity: 250,
        minBatchQuantity: 100,
        maxBatchQuantity: 500,
      }),
    };

    const result = await new GetActivationCodeBatchCreationPolicyUseCase(
      policyService as never,
    ).execute();

    expect(result).toEqual({
      defaultBatchQuantity: 250,
      minBatchQuantity: 100,
      maxBatchQuantity: 500,
    });
  });

  it('keeps malformed environment policy values within system limits', async () => {
    const policyService = {
      get: jest.fn().mockResolvedValue({
        expiryMonths: 6,
        defaultBatchQuantity: 500,
        minBatchQuantity: 1,
        maxBatchQuantity: 20_000,
      }),
    };

    const result = await new GetActivationCodeBatchCreationPolicyUseCase(
      policyService as never,
    ).execute();

    expect(result).toEqual({
      defaultBatchQuantity: 500,
      minBatchQuantity: 50,
      maxBatchQuantity: 10_000,
    });
  });
});
