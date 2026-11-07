import { resolveTextCodeFontSizePt } from '@/modules/activation-codes/services/activation-label-text-fit.util';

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
