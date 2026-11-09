import 'reflect-metadata';
import { PrintableActivationLabelsQueryDto } from '@/modules/activation-codes/dto/printable-activation-labels-query.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

describe('PrintableActivationLabelsQueryDto', () => {
  it.each(['A4_SHEET', 'THERMAL_ROLL'])(
    'accepts the supported print mode %s',
    async (printMode) => {
      const dto = plainToInstance(PrintableActivationLabelsQueryDto, {
        printMode,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    },
  );

  it('rejects an unsupported print mode', async () => {
    const dto = plainToInstance(PrintableActivationLabelsQueryDto, {
      printMode: 'DIRECT_PRINTER',
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'printMode' }),
      ]),
    );
  });

  it('parses a two-up thermal layout from query parameters', async () => {
    const dto = plainToInstance(PrintableActivationLabelsQueryDto, {
      columnGapMm: '1.5',
      labelsPerRow: '2',
      printMode: 'THERMAL_ROLL',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.columnGapMm).toBe(1.5);
    expect(dto.labelsPerRow).toBe(2);
  });

  it.each([
    { columnGapMm: -0.1, labelsPerRow: 2 },
    { columnGapMm: 0, labelsPerRow: 3 },
  ])('rejects an invalid thermal row layout %#', async (query) => {
    const dto = plainToInstance(PrintableActivationLabelsQueryDto, query);

    await expect(validate(dto)).resolves.not.toHaveLength(0);
  });

  it.each(['TEXT', 'QR'])(
    'accepts the supported label type %s',
    async (labelType) => {
      const dto = plainToInstance(PrintableActivationLabelsQueryDto, {
        labelType,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    },
  );

  it('rejects an unsupported label type', async () => {
    const dto = plainToInstance(PrintableActivationLabelsQueryDto, {
      labelType: 'BARCODE',
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'labelType' }),
      ]),
    );
  });
});
