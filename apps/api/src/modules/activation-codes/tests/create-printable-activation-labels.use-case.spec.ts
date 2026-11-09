import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';
import { ActivationCodeCryptoService } from '@/modules/activation-codes/services/activation-code-crypto.service';
import { ActivationLabelQrService } from '@/modules/activation-codes/services/activation-label-qr.service';
import { CreatePrintableActivationLabelsUseCase } from '@/modules/activation-codes/use-cases/create-printable-activation-labels.use-case';
import { HtmlPdfRendererService } from '@/modules/warranty-certificates/services/html-pdf-renderer.service';

describe('CreatePrintableActivationLabelsUseCase', () => {
  it('decrypts selected available codes and renders a PDF', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB-20260831-ABC',
        product_name: 'Camera hành trình',
        product_sku: 'SKU-001',
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: [
          { code_ciphertext: 'cipher-1' },
          { code_ciphertext: 'cipher-2' },
        ],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const crypto = {
      decrypt: jest.fn((value: string) => value.replace('cipher-', 'SP-')),
    } as unknown as ActivationCodeCryptoService;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;
    const qr = {
      createSvg: jest
        .fn()
        .mockImplementation(
          async (code: string) => `<svg data-code="${code}"></svg>`,
        ),
    } as unknown as ActivationLabelQrService;
    const onProgress = jest.fn().mockResolvedValue(undefined);

    const result = await new CreatePrintableActivationLabelsUseCase(
      repository,
      crypto,
      pdfRenderer,
      qr,
    ).execute('batch-id', {
      from: 1,
      labelType: 'QR',
      onProgress,
      to: 1,
    });

    expect(crypto.decrypt).toHaveBeenCalledWith('cipher-1');
    expect(crypto.decrypt).not.toHaveBeenCalledWith('cipher-2');
    expect(qr.createSvg).toHaveBeenCalledWith('SP-1', {
      foregroundColor: '#000000',
      qrSizeMm: null,
      qrStyle: 'SQUARE',
      showActivationCode: true,
      showExpiryDate: true,
      showScanInstruction: true,
    });
    expect(pdfRenderer.createPdf).toHaveBeenCalledWith(
      expect.stringContaining('<svg data-code="SP-1"></svg>'),
    );
    expect(result.filename).toBe('ACB-20260831-ABC-qr-labels.pdf');
    expect(result.pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(onProgress.mock.calls.map(([progress]) => progress)).toEqual([
      25, 40, 80,
    ]);
  });

  it('rejects an invalid range', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        product_name: 'Product',
        product_sku: 'SKU',
        expires_at: new Date(),
        codes: [{ code_ciphertext: 'cipher' }],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const useCase = new CreatePrintableActivationLabelsUseCase(
      repository,
      {} as ActivationCodeCryptoService,
      {} as HtmlPdfRendererService,
      {} as ActivationLabelQrService,
    );

    await expect(
      useCase.execute('batch-id', { from: 2, to: 1 }),
    ).rejects.toMatchObject({
      code: 'ACTIVATION_LABEL_RANGE_INVALID',
    });
  });

  it('renders using the requested label dimensions', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        product_name: 'Product',
        product_sku: 'SKU',
        expires_at: new Date(),
        codes: [{ code_ciphertext: 'cipher' }],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;
    const qr = {
      createSvg: jest.fn().mockResolvedValue('<svg></svg>'),
    } as unknown as ActivationLabelQrService;

    await new CreatePrintableActivationLabelsUseCase(
      repository,
      { decrypt: jest.fn().mockReturnValue('SP-1') } as never,
      pdfRenderer,
      qr,
    ).execute('batch-id', {
      labelHeightMm: 20,
      labelWidthMm: 40,
    });

    expect(pdfRenderer.createPdf).toHaveBeenCalledWith(
      expect.stringContaining(
        'grid-template-columns:repeat(4,40mm);grid-template-rows:repeat(13,20mm)',
      ),
    );
  });

  it('does not render a PDF when any selected QR cannot be generated', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        product_name: null,
        product_sku: null,
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: [{ code_ciphertext: 'cipher' }],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn(),
    } as unknown as HtmlPdfRendererService;
    const qr = {
      createSvg: jest.fn().mockRejectedValue(new Error('QR failed')),
    } as unknown as ActivationLabelQrService;

    const useCase = new CreatePrintableActivationLabelsUseCase(
      repository,
      { decrypt: jest.fn().mockReturnValue('SP-1') } as never,
      pdfRenderer,
      qr,
    );

    await expect(
      useCase.execute('batch-id', { labelType: 'QR' }),
    ).rejects.toThrow('QR failed');
    expect(pdfRenderer.createPdf).not.toHaveBeenCalled();
  });

  it('reports progress while generating a large QR batch', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        product_name: null,
        product_sku: null,
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: Array.from({ length: 100 }, (_, index) => ({
          code_ciphertext: `cipher-${index}`,
        })),
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;
    const qr = {
      createSvg: jest.fn().mockResolvedValue('<svg></svg>'),
    } as unknown as ActivationLabelQrService;
    const onProgress = jest.fn().mockResolvedValue(undefined);

    await new CreatePrintableActivationLabelsUseCase(
      repository,
      {
        decrypt: jest.fn((value: string) => value.replace('cipher-', 'SP-')),
      } as never,
      pdfRenderer,
      qr,
    ).execute('batch-id', { labelType: 'QR', onProgress });

    expect(qr.createSvg).toHaveBeenCalledTimes(100);
    expect(onProgress.mock.calls.map(([progress]) => progress)).toEqual([
      25, 33, 40, 80,
    ]);
  });

  it('renders thermal labels with one physical page per code', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: [
          { code_ciphertext: 'cipher-1' },
          { code_ciphertext: 'cipher-2' },
        ],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;

    await new CreatePrintableActivationLabelsUseCase(
      repository,
      {
        decrypt: jest.fn((value: string) => value.replace('cipher-', 'SP-')),
      } as never,
      pdfRenderer,
      {
        createSvg: jest.fn().mockResolvedValue('<svg></svg>'),
      } as never,
    ).execute('batch-id', {
      labelHeightMm: 30,
      labelType: 'QR',
      labelWidthMm: 50,
      printMode: 'THERMAL_ROLL',
    });

    expect(pdfRenderer.createPdf).toHaveBeenCalledWith(
      expect.stringContaining('@page{size:50mm 30mm;margin:0}'),
    );
    const html = (pdfRenderer.createPdf as jest.Mock).mock.calls[0][0];
    expect(html.match(/class="sheet"/g) ?? []).toHaveLength(2);
  });

  it('renders two thermal labels on each physical page', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: [
          { code_ciphertext: 'cipher-1' },
          { code_ciphertext: 'cipher-2' },
          { code_ciphertext: 'cipher-3' },
        ],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;

    await new CreatePrintableActivationLabelsUseCase(
      repository,
      {
        decrypt: jest.fn((value: string) => value.replace('cipher-', 'SP-')),
      } as never,
      pdfRenderer,
      {
        createSvg: jest.fn().mockResolvedValue('<svg></svg>'),
      } as never,
    ).execute('batch-id', {
      columnGapMm: 2,
      labelHeightMm: 22,
      labelsPerRow: 2,
      labelType: 'QR',
      labelWidthMm: 35,
      printMode: 'THERMAL_ROLL',
    });

    const html = (pdfRenderer.createPdf as jest.Mock).mock.calls[0][0];
    expect(html).toContain('@page{size:72mm 22mm;margin:0}');
    expect(html.match(/class="sheet"/g) ?? []).toHaveLength(2);
    expect(html.match(/class="label label--/g) ?? []).toHaveLength(3);
  });

  it('does not generate QR images for the legacy text label type', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: [{ code_ciphertext: 'cipher-1' }],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;
    const qr = {
      createSvg: jest.fn(),
    } as unknown as ActivationLabelQrService;

    const result = await new CreatePrintableActivationLabelsUseCase(
      repository,
      { decrypt: jest.fn().mockReturnValue('SP-1') } as never,
      pdfRenderer,
      qr,
    ).execute('batch-id', { labelType: 'TEXT' });

    expect(qr.createSvg).not.toHaveBeenCalled();
    expect(pdfRenderer.createPdf).toHaveBeenCalledWith(
      expect.stringContaining('label--text'),
    );
    expect(result.filename).toBe('ACB-labels.pdf');
  });

  it('uses the persisted QR render options for both the SVG and template', async () => {
    const repository = {
      findWithCodes: jest.fn().mockResolvedValue({
        batch_code: 'ACB',
        expires_at: new Date('2027-02-28T00:00:00Z'),
        codes: [{ code_ciphertext: 'cipher-1' }],
      }),
    } as unknown as ActivationCodeBatchesRepository;
    const pdfRenderer = {
      createPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    } as unknown as HtmlPdfRendererService;
    const qr = {
      createSvg: jest.fn().mockResolvedValue('<svg data-style="rounded"/>'),
    } as unknown as ActivationLabelQrService;
    const renderOptions = {
      foregroundColor: '#B91C1C' as const,
      qrSizeMm: null,
      qrStyle: 'ROUNDED' as const,
      showActivationCode: false,
      showExpiryDate: false,
      showScanInstruction: true,
    };

    await new CreatePrintableActivationLabelsUseCase(
      repository,
      { decrypt: jest.fn().mockReturnValue('SP-1') } as never,
      pdfRenderer,
      qr,
    ).execute('batch-id', {
      labelType: 'QR',
      renderOptions,
    });

    expect(qr.createSvg).toHaveBeenCalledWith('SP-1', renderOptions);
    const html = (pdfRenderer.createPdf as jest.Mock).mock.calls[0]?.[0];
    expect(html).toContain('Quét QR để kích hoạt');
    expect(html).not.toContain('Mã kích hoạt bảo hành');
    expect(html).not.toContain('Kích hoạt trước');
  });
});
