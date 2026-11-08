const POINTS_PER_MILLIMETER = 72 / 25.4;
const POINTS_PER_PIXEL = 72 / 96;
const TEXT_CODE_MAX_FONT_SIZE_PT = 9;
const QR_CODE_MAX_FONT_SIZE_PT = 7;
const TEXT_CODE_WIDTH_SAFETY_RATIO = 0.98;
const QR_CODE_WIDTH_SAFETY_RATIO = 0.94;
const QR_CODE_LETTER_SPACING_PX = 0.15;
const WIDEST_SUPPORTED_GLYPH_WIDTH_EM = 0.9669;

/**
 * Glyph advances measured in em for the bold label font. Unknown characters
 * intentionally use the widest supported glyph so malformed legacy codes
 * shrink safely instead of being clipped.
 */
const OPEN_SANS_BOLD_GLYPH_WIDTH_EM: Readonly<Record<string, number>> = {
  "-": 0.3219,
  "2": 0.5719,
  "3": 0.5719,
  "4": 0.5719,
  "5": 0.5719,
  "6": 0.5719,
  "7": 0.5719,
  "8": 0.5719,
  "9": 0.5719,
  A: 0.69,
  B: 0.6719,
  C: 0.6373,
  D: 0.7403,
  E: 0.5602,
  F: 0.5489,
  G: 0.7242,
  H: 0.7652,
  J: 0.3311,
  K: 0.6641,
  L: 0.565,
  M: 0.943,
  N: 0.8131,
  P: 0.628,
  Q: 0.7959,
  R: 0.6602,
  S: 0.5508,
  T: 0.5792,
  U: 0.7559,
  V: 0.65,
  W: WIDEST_SUPPORTED_GLYPH_WIDTH_EM,
  X: 0.667,
  Y: 0.6241,
  Z: 0.5792,
};

/** Arial Bold metrics also match Chromium's Liberation Sans Bold fallback. */
const ARIAL_BOLD_GLYPH_WIDTH_EM: Readonly<Record<string, number>> = {
  "-": 0.333,
  "0": 0.556,
  "1": 0.556,
  "2": 0.556,
  "3": 0.556,
  "4": 0.556,
  "5": 0.556,
  "6": 0.556,
  "7": 0.556,
  "8": 0.556,
  "9": 0.556,
  A: 0.667,
  B: 0.667,
  C: 0.722,
  D: 0.722,
  E: 0.611,
  F: 0.556,
  G: 0.778,
  H: 0.722,
  I: 0.278,
  J: 0.5,
  K: 0.667,
  L: 0.556,
  M: 0.833,
  N: 0.722,
  O: 0.778,
  P: 0.667,
  Q: 0.778,
  R: 0.722,
  S: 0.667,
  T: 0.611,
  U: 0.722,
  V: 0.667,
  W: 0.944,
  X: 0.667,
  Y: 0.667,
  Z: 0.611,
};

export function resolveTextCodeFontSizePt(
  code: string,
  availableWidthMm: number,
) {
  return resolveCodeFontSizePt(
    code,
    availableWidthMm,
    TEXT_CODE_MAX_FONT_SIZE_PT,
    OPEN_SANS_BOLD_GLYPH_WIDTH_EM,
    TEXT_CODE_WIDTH_SAFETY_RATIO,
  );
}

export function resolveQrCodeFontSizePt(
  code: string,
  availableWidthMm: number,
) {
  return resolveCodeFontSizePt(
    code,
    availableWidthMm,
    QR_CODE_MAX_FONT_SIZE_PT,
    ARIAL_BOLD_GLYPH_WIDTH_EM,
    QR_CODE_WIDTH_SAFETY_RATIO,
    QR_CODE_LETTER_SPACING_PX,
  );
}

function resolveCodeFontSizePt(
  code: string,
  availableWidthMm: number,
  maxFontSizePt: number,
  glyphWidths: Readonly<Record<string, number>>,
  safetyRatio: number,
  letterSpacingPx = 0,
) {
  const codeWidthEm = Array.from(code).reduce(
    (width, character) =>
      width + (glyphWidths[character] ?? WIDEST_SUPPORTED_GLYPH_WIDTH_EM),
    0,
  );
  const availableWidthPt =
    availableWidthMm * POINTS_PER_MILLIMETER * safetyRatio;
  const letterSpacingPt =
    Math.max(0, code.length - 1) * letterSpacingPx * POINTS_PER_PIXEL;

  return roundToTenths(
    Math.min(maxFontSizePt, (availableWidthPt - letterSpacingPt) / codeWidthEm),
  );
}

function roundToTenths(value: number) {
  return Math.round(value * 10) / 10;
}
