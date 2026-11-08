import {
  createActivationQrLabelRenderOptionsFingerprint,
  resolveActivationQrLabelRenderOptions,
  resolveStoredActivationQrLabelRenderOptions,
} from '@/modules/activation-codes/utils/activation-label-render-options.util';

describe('activation label render options', () => {
  it('fills missing values with safe defaults', () => {
    expect(
      resolveActivationQrLabelRenderOptions(undefined, 'A4_SHEET'),
    ).toEqual({
      foregroundColor: '#000000',
      qrSizeMm: null,
      qrStyle: 'SQUARE',
      showActivationCode: true,
      showExpiryDate: true,
      showScanInstruction: true,
    });
  });

  it('forces thermal QR labels to black while preserving other choices', () => {
    expect(
      resolveActivationQrLabelRenderOptions(
        {
          foregroundColor: '#B91C1C',
          qrStyle: 'ROUNDED',
          showActivationCode: false,
        },
        'THERMAL_ROLL',
      ),
    ).toEqual({
      foregroundColor: '#000000',
      qrSizeMm: null,
      qrStyle: 'ROUNDED',
      showActivationCode: false,
      showExpiryDate: true,
      showScanInstruction: true,
    });
  });

  it('accepts safe custom HEX colors and normalizes them', () => {
    expect(
      resolveActivationQrLabelRenderOptions(
        { foregroundColor: '#123456' },
        'A4_SHEET',
      ).foregroundColor,
    ).toBe('#123456');
    expect(
      resolveActivationQrLabelRenderOptions(
        { foregroundColor: '#0a3b5c' },
        'A4_SHEET',
      ).foregroundColor,
    ).toBe('#0A3B5C');
  });

  it('rejects malformed or low-contrast custom colors', () => {
    expect(() =>
      resolveActivationQrLabelRenderOptions(
        { foregroundColor: '#FFFFFF' },
        'A4_SHEET',
      ),
    ).toThrow('Activation QR label render options are invalid');
    expect(() =>
      resolveActivationQrLabelRenderOptions(
        { foregroundColor: '#GGGGGG' },
        'A4_SHEET',
      ),
    ).toThrow('Activation QR label render options are invalid');
  });

  it('falls back safely for a missing or malformed legacy snapshot', () => {
    expect(
      resolveStoredActivationQrLabelRenderOptions(null, 'A4_SHEET'),
    ).toEqual(
      resolveStoredActivationQrLabelRenderOptions(
        { foregroundColor: '#FFFFFF' },
        'A4_SHEET',
      ),
    );
  });

  it('creates stable and distinct fingerprints from normalized options', () => {
    const defaults = resolveActivationQrLabelRenderOptions(
      undefined,
      'A4_SHEET',
    );
    const hiddenCode = resolveActivationQrLabelRenderOptions(
      { showActivationCode: false },
      'A4_SHEET',
    );

    expect(createActivationQrLabelRenderOptionsFingerprint(defaults)).toMatch(
      /^[a-f0-9]{12}$/,
    );
    expect(createActivationQrLabelRenderOptionsFingerprint(defaults)).not.toBe(
      createActivationQrLabelRenderOptionsFingerprint(hiddenCode),
    );
    expect(createActivationQrLabelRenderOptionsFingerprint(defaults)).not.toBe(
      createActivationQrLabelRenderOptionsFingerprint(
        resolveActivationQrLabelRenderOptions({ qrSizeMm: 10 }, 'A4_SHEET'),
      ),
    );
  });
});
