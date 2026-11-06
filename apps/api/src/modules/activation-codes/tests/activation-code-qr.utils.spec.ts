import {
  isActivationCodeFormatValid,
  normalizeActivationCode,
} from '@repo/shared/utils';

describe('activation code QR shared utilities', () => {
  it('normalizes an activation code before it is embedded in a QR payload', () => {
    expect(normalizeActivationCode('  sp-abcd1234  ')).toBe('SP-ABCD1234');
  });

  it.each(['SP-ABCD1234', 'SP-23456789ABCDEFGH'])(
    'accepts a printable activation code %s',
    (code) => {
      expect(isActivationCodeFormatValid(code)).toBe(true);
    },
  );

  it.each(['SP A', 'SP_ABCDEF', 'ABC', ''])(
    'rejects an unsafe activation code %s',
    (code) => {
      expect(isActivationCodeFormatValid(code)).toBe(false);
    },
  );
});
