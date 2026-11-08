import 'reflect-metadata';
import { RequestActivationLabelPrintJobDto } from '@/modules/activation-codes/dto/request-activation-label-print-job.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

describe('RequestActivationLabelPrintJobDto', () => {
  it('accepts and normalizes supported QR render options', async () => {
    const dto = plainToInstance(RequestActivationLabelPrintJobDto, {
      renderOptions: {
        foregroundColor: '#b91c1c',
        qrStyle: 'ROUNDED',
        showActivationCode: false,
        showExpiryDate: true,
        showScanInstruction: false,
        qrSizeMm: '12.5',
      },
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.renderOptions?.foregroundColor).toBe('#B91C1C');
    expect(dto.renderOptions?.qrSizeMm).toBe(12.5);
  });

  it('rejects unsupported colors and styles', async () => {
    const dto = plainToInstance(RequestActivationLabelPrintJobDto, {
      renderOptions: {
        foregroundColor: '#FFFFFF',
        qrStyle: 'DOTS',
      },
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'renderOptions' }),
      ]),
    );
  });

  it('rejects a custom QR size below the safe minimum', async () => {
    const dto = plainToInstance(RequestActivationLabelPrintJobDto, {
      renderOptions: { qrSizeMm: 7.9 },
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'renderOptions' }),
      ]),
    );
  });
});
