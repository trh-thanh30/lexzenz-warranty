const POINTS_PER_MILLIMETER = 72 / 25.4;
const TEXT_CODE_MAX_FONT_SIZE_PT = 9;
const TEXT_CODE_WIDTH_SAFETY_RATIO = 0.98;
const WIDEST_SUPPORTED_GLYPH_WIDTH_EM = 0.9669;

/**
 * Glyph advances measured in em for Open Sans Bold in the Chromium PDF
 * renderer. Unknown characters intentionally use the widest supported glyph
 * so legacy or malformed codes shrink safely instead of being clipped.
 */
const OPEN_SANS_BOLD_GLYPH_WIDTH_EM: Readonly<Record<string, number>> = {
  '-': 0.3219,
  '2': 0.5719,
  '3': 0.5719,
  '4': 0.5719,
  '5': 0.5719,
  '6': 0.5719,
  '7': 0.5719,
  '8': 0.5719,
  '9': 0.5719,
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

export function resolveTextCodeFontSizePt(
  code: string,
  availableWidthMm: number,
) {
  const codeWidthEm = Array.from(code).reduce(
    (width, character) =>
      width +
      (OPEN_SANS_BOLD_GLYPH_WIDTH_EM[character] ??
        WIDEST_SUPPORTED_GLYPH_WIDTH_EM),
    0,
  );
  const availableWidthPt =
    availableWidthMm * POINTS_PER_MILLIMETER * TEXT_CODE_WIDTH_SAFETY_RATIO;

  return roundToTenths(
    Math.min(TEXT_CODE_MAX_FONT_SIZE_PT, availableWidthPt / codeWidthEm),
  );
}

function roundToTenths(value: number) {
  return Math.round(value * 10) / 10;
}
