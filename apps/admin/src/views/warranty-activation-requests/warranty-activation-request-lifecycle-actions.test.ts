import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const tableSource = readFileSync(
  new URL(
    "./components/warranty-activation-requests-table.tsx",
    import.meta.url,
  ),
  "utf8",
);
const dialogSource = readFileSync(
  new URL(
    "./components/warranty-activation-request-lifecycle-dialog.tsx",
    import.meta.url,
  ),
  "utf8",
);

test("shows lifecycle actions only for eligible states and permissions", () => {
  assert.match(tableSource, /WARRANTY_ACTIVATION_REQUEST_CANCEL/);
  assert.match(tableSource, /WARRANTY_ACTIVATION_REQUEST_DELETE/);
  assert.match(tableSource, /WARRANTY_ACTIVATION_REQUEST_RESTORE/);
  assert.match(tableSource, /request\.status !== "ACTIVATED"/);
  assert.match(tableSource, /PERMISSIONS\.WARRANTY_VOID/);
  assert.match(tableSource, /\["REJECTED", "CANCELLED"\]/);
});

test("requires a reason for cancel and delete but not restore", () => {
  assert.match(dialogSource, /const requiresReason = action !== "restore"/);
  assert.match(dialogSource, /normalizedReason\.length < 3/);
});
