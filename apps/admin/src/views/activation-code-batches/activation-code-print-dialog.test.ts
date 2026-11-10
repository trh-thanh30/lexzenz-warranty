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
const qrSettingsSource = readFileSync(
  new URL(
    "./components/activation-code-qr-label-settings.tsx",
    import.meta.url,
  ),
  "utf8",
);
const thermalLayoutSource = readFileSync(
  new URL(
    "./components/activation-code-thermal-layout-settings.tsx",
    import.meta.url,
  ),
  "utf8",
);
const constantsSource = readFileSync(
  new URL("./activation-code-batches.constants.ts", import.meta.url),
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
  assert.match(dialogSource, /if \(open\) resetForm\(\)/);
  assert.match(dialogSource, /setPrintMode\("A4_SHEET"\)/);
});

test("thermal print settings support one or two labels per row", () => {
  assert.match(constantsSource, /DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW = 2/);
  assert.match(constantsSource, /DEFAULT_ADMIN_THERMAL_LABEL_WIDTH_MM = 35/);
  assert.match(constantsSource, /DEFAULT_ADMIN_THERMAL_LABEL_HEIGHT_MM = 22/);
  assert.match(dialogSource, /DEFAULT_ACTIVATION_THERMAL_QR_SIZE_MM/);
  assert.match(dialogSource, /DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW/);
  assert.match(dialogSource, /DEFAULT_ACTIVATION_LABELS_PER_ROW/);
  assert.match(dialogSource, /DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM/);
  assert.match(thermalLayoutSource, /MAX_ACTIVATION_LABEL_COLUMN_GAP_MM/);
  assert.match(dialogSource, /isActivationLabelThermalLayoutValid/);
  assert.match(dialogSource, /labelsPerRow/);
  assert.match(dialogSource, /columnGapMm/);
  assert.match(thermalLayoutSource, /value="1"/);
  assert.match(thermalLayoutSource, /value="2"/);
  assert.match(dialogSource, /printMode === "THERMAL_ROLL"/);
  assert.match(thermalLayoutSource, /labelsPerRow === 2/);
  assert.match(dialogSource, /!hasValidThermalLayout/);
  assert.match(dialogSource, /handlePrintModeChange/);
  assert.match(
    dialogSource,
    /setLabelWidthMm\(String\(DEFAULT_ADMIN_THERMAL_LABEL_WIDTH_MM\)\)/,
  );
  assert.match(
    dialogSource,
    /setLabelHeightMm\(String\(DEFAULT_ADMIN_THERMAL_LABEL_HEIGHT_MM\)\)/,
  );
  assert.match(
    dialogSource,
    /qrSizeMm:\s*labelType === "QR"\s*\? DEFAULT_ACTIVATION_THERMAL_QR_SIZE_MM/,
  );
  assert.ok(
    thermalLayoutSource.indexOf('value="2"') <
      thermalLayoutSource.indexOf('value="1"'),
  );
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

test("QR print dialog sends per-job render settings and resets them when opened", () => {
  assert.match(dialogSource, /DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS/);
  assert.match(dialogSource, /effectiveRenderOptions/);
  assert.match(dialogSource, /renderOptions: effectiveRenderOptions/);
  assert.match(dialogSource, /<ActivationCodeQrLabelSettings/);
  assert.match(dialogSource, /labelType === "QR"/);
  assert.match(dialogSource, /foregroundColor: "#000000"/);
});

test("QR settings expose style, safe colors, and optional label copy", () => {
  assert.match(qrSettingsSource, /ACTIVATION_QR_LABEL_FOREGROUND_COLORS/);
  assert.match(qrSettingsSource, /value="SQUARE"/);
  assert.match(qrSettingsSource, /value="ROUNDED"/);
  assert.equal(qrSettingsSource.match(/<QrContentSwitch/g)?.length, 3);
  assert.match(qrSettingsSource, /printMode === "THERMAL_ROLL"/);
  assert.match(qrSettingsSource, /value="AUTO"/);
  assert.match(qrSettingsSource, /value="CUSTOM"/);
  assert.match(qrSettingsSource, /qrSizeRange\.automatic/);
  assert.match(qrSettingsSource, /qrSizeMm/);
  assert.match(qrSettingsSource, /type="color"/);
  assert.match(qrSettingsSource, /<Pencil/);
  assert.match(qrSettingsSource, /qrColorCustom/);
  assert.match(qrSettingsSource, /isActivationQrForegroundColorValid/);
  assert.match(dialogSource, /hasValidQrColor/);
});

test("both print forms can restore every field to its defaults", () => {
  assert.match(dialogSource, /const resetForm = useCallback/);
  assert.match(dialogSource, /setFrom\("1"\)/);
  assert.match(dialogSource, /setTo\(String\(batch\.quantity\)\)/);
  assert.match(dialogSource, /setPrintMode\("A4_SHEET"\)/);
  assert.match(
    dialogSource,
    /setLabelsPerRow\(DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW\)/,
  );
  assert.match(
    dialogSource,
    /setColumnGapMm\(String\(DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM\)\)/,
  );
  assert.match(dialogSource, /DEFAULT_ACTIVATION_LABEL_WIDTH_MM/);
  assert.match(dialogSource, /DEFAULT_ACTIVATION_LABEL_HEIGHT_MM/);
  assert.match(dialogSource, /DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS/);
  assert.match(dialogSource, /onClick=\{resetForm\}/);
  assert.match(dialogSource, /restoreDefaults/);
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
      "thermalLayoutTitle",
      "thermalLayoutDescription",
      "thermalOneLabelPerRow",
      "thermalTwoLabelsPerRow",
      "thermalColumnGap",
      "thermalPageSize",
      "thermalLayoutInvalid",
      "printScaleGuidance",
      "printThermalDriverGuidance",
      "qrPrintAction",
      "qrPrintTitle",
      "qrPrintDescription",
      "textPrintPreviewTitle",
      "printSettingsTab",
      "printPreviewTab",
      "qrAppearanceTitle",
      "qrStyleTitle",
      "qrStyleSquare",
      "qrStyleRounded",
      "qrColorTitle",
      "qrColorCustom",
      "qrColorInvalid",
      "qrThermalColorNotice",
      "qrContentTitle",
      "qrShowActivationCode",
      "qrShowExpiryDate",
      "qrShowScanInstruction",
      "qrSizeTitle",
      "qrSizeAuto",
      "qrSizeCustom",
      "qrSizeInput",
      "qrSizeAutoDescription",
      "qrSizeCustomDescription",
      "qrSizeInvalid",
      "restoreDefaults",
    ]) {
      assert.equal(typeof activationCodes[key], "string", key);
    }
  }
});
