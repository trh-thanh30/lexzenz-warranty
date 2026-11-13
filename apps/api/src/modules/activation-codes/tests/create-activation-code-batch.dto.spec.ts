import { CreateActivationCodeBatchDto } from '@/modules/activation-codes/dto/create-activation-code-batch.dto';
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
