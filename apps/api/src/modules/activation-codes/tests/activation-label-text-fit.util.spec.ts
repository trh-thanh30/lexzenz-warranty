import {
  resolveQrCodeFontSizePt,
  resolveTextCodeFontSizePt,
} from '@/modules/activation-codes/services/activation-label-text-fit.util';

describe('resolveTextCodeFontSizePt', () => {
  it('keeps a common generated code at the maximum font size', () => {
    expect(resolveTextCodeFontSizePt('SP-LHTZS5S3KKZMZAYZ', 39.7)).toBe(9);
  });

  it('shrinks wide generated codes to stay inside the printable width', () => {
    expect(resolveTextCodeFontSizePt('SP-WWWWWWWWWWWWWWWW', 39.7)).toBe(6.5);
    expect(resolveTextCodeFontSizePt('SP-WWWWWWWWWWWWWWWW', 25.8)).toBe(4.2);
  });

  it('uses a conservative width for unexpected legacy characters', () => {
    expect(resolveTextCodeFontSizePt('SP-0000000000000000', 39.7)).toBe(6.5);
  });
});

describe('resolveQrCodeFontSizePt', () => {
  it('keeps the current 7pt size for codes that fit beside the QR', () => {
    expect(resolveQrCodeFontSizePt('SP-D9RD35H8L2PXA', 27.9)).toBe(7);
  });

  it('only shrinks wide codes enough to fit the available copy width', () => {
    expect(resolveQrCodeFontSizePt('SP-WWWWWWWWWWWWWWWW', 27.9)).toBe(4.3);
  });

  it('uses Arial metrics and letter spacing for production-length QR codes', () => {
    expect(resolveQrCodeFontSizePt('SP-JSHFUZPZ6FQS8ZF', 27.9)).toBe(6.6);
    expect(resolveQrCodeFontSizePt('SP-QF53HH3DBBT8LQUC', 27.9)).toBe(6);
  });
});
