import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const formSource = readFileSync(
  new URL(
    "../src/views/warranty/components/warranty-activation-request-form.tsx",
    import.meta.url,
  ),
  "utf8",
);
const utilsSource = readFileSync(
  new URL(
    "../src/views/warranty/warranty-activation.utils.ts",
    import.meta.url,
  ),
  "utf8",
);

test("public activation displays installation time in a disabled picker", () => {
  assert.match(
    formSource,
    /form\.setValue\(\s*"installedAt",\s*getCurrentWarrantyActivationDateTimeValue\(\)/,
  );
  assert.match(formSource, /if \(form\.getValues\("installedAt"\)\) return/);
  assert.match(
    utilsSource,
    /now\.getFullYear\(\).*now\.getMonth\(\).*now\.getDate\(\).*now\.getHours\(\).*now\.getMinutes\(\)/s,
  );
  assert.match(formSource, /name="installedAt"/);
  assert.match(formSource, /<DateTimePicker[\s\S]*?disabled/);
});

test("QR uses scan time while direct entry refreshes time when submitted", () => {
  assert.match(
    formSource,
    /form\.setValue\(\s*"activationCode"[\s\S]*?form\.setValue\(\s*"installedAt",\s*getCurrentWarrantyActivationDateTimeValue\(\)/,
  );
  assert.match(
    formSource,
    /const installedAt = wasActivationCodePrefilled\s*\? values\.installedAt\s*:\s*getCurrentWarrantyActivationDateTimeValue\(\)/,
  );
});

test("resetting the activation form refreshes its internal installation time", () => {
  assert.match(
    formSource,
    /form\.reset\(\{\s*\.\.\.defaultValues,\s*installedAt: getCurrentWarrantyActivationDateTimeValue\(\)/,
  );
});
