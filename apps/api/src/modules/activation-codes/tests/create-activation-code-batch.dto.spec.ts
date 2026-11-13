import { CreateActivationCodeBatchDto } from '@/modules/activation-codes/dto/create-activation-code-batch.dto';
import { UpdateActivationCodeBatchDto } from '@/modules/activation-codes/dto/update-activation-code-batch.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

describe('CreateActivationCodeBatchDto', () => {
  it('normalizes a custom prefix', async () => {
    const dto = plainToInstance(CreateActivationCodeBatchDto, {
      prefix: ' lex ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.prefix).toBe('LEX');
  });

  it.each(['A', 'TOO-LONG-PREFIX', 'LÉX', 'LEX_1'])(
    'rejects invalid prefix %s',
    async (prefix) => {
      const dto = plainToInstance(CreateActivationCodeBatchDto, { prefix });

      await expect(validate(dto)).resolves.not.toHaveLength(0);
    },
  );
});

describe('UpdateActivationCodeBatchDto', () => {
  it('normalizes an arbitrary valid replacement prefix', async () => {
    const dto = plainToInstance(UpdateActivationCodeBatchDto, {
      batchName: 'Lô cảm biến',
      prefix: ' fjk1 ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.prefix).toBe('FJK1');
  });

  it.each(['A', 'L-EX', 'PREFIX_TOO_LONG'])(
    'rejects invalid replacement prefix %s',
    async (prefix) => {
      const dto = plainToInstance(UpdateActivationCodeBatchDto, {
        batchName: 'Lô cảm biến',
        prefix,
      });
      await expect(validate(dto)).resolves.not.toHaveLength(0);
    },
  );
});
