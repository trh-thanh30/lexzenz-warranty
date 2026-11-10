import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dialogSource = readFileSync(
  new URL("./components/activation-code-print-dialog.tsx", import.meta.url),
  "utf8",
);
const previewSource = readFileSync(
  new URL("./components/activation-code-label-preview.tsx", import.meta.url),
  "utf8",
);
const viMessages = JSON.parse(
  readFileSync(new URL("../../messages/vi.json", import.meta.url), "utf8"),
);
const enMessages = JSON.parse(
  readFileSync(new URL("../../messages/en.json", import.meta.url), "utf8"),
);

test("print dialog renders a visual label preview from the selected settings", () => {
  assert.match(dialogSource, /<ActivationCodeLabelPreview/);
  assert.match(dialogSource, /labelHeightMm=\{parsedLabelHeightMm\}/);
  assert.match(dialogSource, /labelWidthMm=\{parsedLabelWidthMm\}/);
  assert.match(dialogSource, /labelType=\{labelType\}/);
  assert.match(dialogSource, /printMode=\{printMode\}/);
  assert.match(dialogSource, /columnGapMm=\{parsedColumnGapMm\}/);
  assert.match(dialogSource, /labelsPerRow=\{labelsPerRow\}/);
  assert.match(dialogSource, /renderOptions=\{effectiveRenderOptions\}/);
});

test("label preview uses sample data and preserves the selected aspect ratio", () => {
  assert.match(previewSource, /SAMPLE_ACTIVATION_CODE = "SP-QRPREVIEW2026"/);
  assert.match(previewSource, /function SampleQrCode/);
  assert.match(previewSource, /labelWidthMm/);
  assert.match(previewSource, /labelHeightMm/);
  assert.match(previewSource, /printMode === "A4_SHEET"/);
  assert.match(previewSource, /labelType === "QR"/);
  assert.match(previewSource, /aspectRatio:/);
  assert.match(previewSource, /maxWidth: "100%"/);
  assert.match(previewSource, /renderOptions\.foregroundColor/);
  assert.match(previewSource, /renderOptions\.qrStyle/);
  assert.match(previewSource, /renderOptions\.showActivationCode/);
  assert.match(previewSource, /renderOptions\.showExpiryDate/);
  assert.match(previewSource, /renderOptions\.showScanInstruction/);
  assert.match(previewSource, /resolveActivationLabelContentLayout/);
  assert.match(
    previewSource,
    /DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM/,
  );
  assert.match(previewSource, /resolveActivationLabelThermalRowWidth/);
  assert.match(previewSource, /previewLabelsPerRow/);
  assert.match(previewSource, /columnGapMm/);
  assert.match(previewSource, /labelsPerRow/);
  assert.match(previewSource, /resolveQrCodeFontSizePt/);
  assert.match(previewSource, /qrSizeMm: renderOptions\.qrSizeMm/);
  assert.match(previewSource, /\{!isQr \? \(/);
  assert.match(previewSource, /\{t\("printPreviewCodeLabel"\)\}/);
  assert.doesNotMatch(previewSource, /<b\s+className="truncate/);
  assert.doesNotMatch(previewSource, /activationCodesService/);
});

test("label preview copy is available in Vietnamese and English", () => {
  for (const messages of [viMessages, enMessages]) {
    const activationCodes = messages.ActivationCodeBatches;
    for (const key of [
      "printPreviewTitle",
      "printPreviewDescription",
      "printPreviewSample",
      "printPreviewCodeLabel",
      "printPreviewGuide",
      "printPreviewExpiry",
      "printPreviewA4Caption",
      "printPreviewThermalCaption",
    ]) {
      assert.equal(typeof activationCodes[key], "string", key);
    }
  }
});
