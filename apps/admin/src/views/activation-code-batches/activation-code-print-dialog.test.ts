import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dialogSource = readFileSync(
  new URL("./components/activation-code-print-dialog.tsx", import.meta.url),
  "utf8",
);
const qrDialogSource = readFileSync(
  new URL("./components/activation-code-qr-print-dialog.tsx", import.meta.url),
  "utf8",
);
const tableSource = readFileSync(
  new URL("./components/activation-code-batches-table.tsx", import.meta.url),
  "utf8",
);
const viMessages = JSON.parse(
  readFileSync(new URL("../../messages/vi.json", import.meta.url), "utf8"),
);
const enMessages = JSON.parse(
  readFileSync(new URL("../../messages/en.json", import.meta.url), "utf8"),
);

test("print dialog keeps the 64-label preset and supports custom dimensions", () => {
  assert.match(dialogSource, /DEFAULT_ACTIVATION_LABEL_WIDTH_MM/);
  assert.match(dialogSource, /DEFAULT_ACTIVATION_LABEL_HEIGHT_MM/);
  assert.match(dialogSource, /labelWidthMm/);
  assert.match(dialogSource, /labelHeightMm/);
  assert.match(dialogSource, /resolveActivationLabelLayout/);
  assert.match(dialogSource, /labelsPerPage/);
});

test("print dialog lets the operator choose A4 or thermal output", () => {
  assert.match(
    dialogSource,
    /useState<ActivationLabelPrintMode>\("A4_SHEET"\)/,
  );
  assert.match(dialogSource, /<RadioGroup/);
  assert.match(dialogSource, /value="A4_SHEET"/);
  assert.match(dialogSource, /value="THERMAL_ROLL"/);
  assert.match(dialogSource, /printMode,/);
  assert.match(dialogSource, /printMode === "A4_SHEET"/);
  assert.match(dialogSource, /printThermalPreview/);
  assert.match(dialogSource, /if \(open\) setPrintMode\("A4_SHEET"\)/);
});

test("batch actions expose separate text and QR print dialogs", () => {
  assert.match(tableSource, /printAction/);
  assert.match(tableSource, /qrPrintAction/);
  assert.match(tableSource, /<ActivationCodePrintDialog/);
  assert.match(tableSource, /<ActivationCodeQrPrintDialog/);
  assert.match(dialogSource, /labelType="TEXT"/);
  assert.match(qrDialogSource, /labelType="QR"/);
  assert.match(dialogSource, /labelType,/);
});

test("print dialog validates the selected range before creating a job", () => {
  assert.match(dialogSource, /hasValidRange/);
  assert.match(dialogSource, /printRangeInvalid/);
  assert.match(dialogSource, /!hasValidRange/);
});

test("print dialog remains scrollable on short mobile screens", () => {
  assert.match(dialogSource, /max-h-\[calc\(100dvh-2rem\)\]/);
  assert.match(dialogSource, /overflow-y-auto/);
});

test("print dialog separates settings and preview while keeping actions outside the tabs", () => {
  assert.match(dialogSource, /<Tabs/);
  assert.match(dialogSource, /value="settings"/);
  assert.match(dialogSource, /value="preview"/);
  assert.match(dialogSource, /printSettingsTab/);
  assert.match(dialogSource, /printPreviewTab/);
  assert.match(dialogSource, /<\/Tabs>\s*<div className="mt-4 flex shrink-0/);
});

test("print mode uses an evenly padded section and tab changes are animated", () => {
  assert.match(
    dialogSource,
    /aria-labelledby="activation-label-print-mode-title"/,
  );
  assert.match(dialogSource, /rounded-lg border border-slate-200/);
  assert.match(dialogSource, /id="activation-label-print-mode-description"/);
  assert.match(dialogSource, /min-h-12 cursor-pointer items-center/);
  assert.match(dialogSource, /data-\[state=active\]:fade-in-0/);
  assert.match(dialogSource, /data-\[state=active\]:slide-in-from-bottom-1/);
  assert.match(dialogSource, /motion-reduce:animate-none/);
  assert.doesNotMatch(dialogSource, /<fieldset/);
  assert.doesNotMatch(dialogSource, /<legend/);
});

test("print layout controls are translated", () => {
  for (const messages of [viMessages, enMessages]) {
    const activationCodes = messages.ActivationCodeBatches;
    for (const key of [
      "printSizeTitle",
      "printSizeDescription",
      "printLabelWidth",
      "printLabelHeight",
      "printLayoutPreview",
      "printLayoutInvalid",
      "printModeTitle",
      "printModeA4",
      "printModeA4Description",
      "printModeThermal",
      "printModeThermalDescription",
      "printRangeInvalid",
      "printThermalPreview",
      "printScaleGuidance",
      "printThermalDriverGuidance",
      "qrPrintAction",
      "qrPrintTitle",
      "qrPrintDescription",
      "textPrintPreviewTitle",
      "printSettingsTab",
      "printPreviewTab",
    ]) {
      assert.equal(typeof activationCodes[key], "string", key);
    }
  }
});
