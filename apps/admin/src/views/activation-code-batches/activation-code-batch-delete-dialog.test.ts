import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dialogSource = readFileSync(
  new URL(
    "./components/activation-code-batch-delete-dialog.tsx",
    import.meta.url,
  ),
  "utf8",
);
const viMessages = JSON.parse(
  readFileSync(new URL("../../messages/vi.json", import.meta.url), "utf8"),
);
const enMessages = JSON.parse(
  readFileSync(new URL("../../messages/en.json", import.meta.url), "utf8"),
);

test("batch delete dialog explains only the blockers that are present", () => {
  assert.match(dialogSource, /data\.pendingApprovalCount > 0/);
  assert.match(dialogSource, /data\.protectedAvailableCount > 0/);
  assert.match(dialogSource, /data\.runningPrintJobCount > 0/);
  assert.match(dialogSource, /blockers\.join\(" "\)/);
  assert.match(dialogSource, /activated: data\?\.activatedCount/);
  assert.match(dialogSource, /revocable: data\?\.revocableCount/);
});

test("batch delete blocker explanations are translated", () => {
  for (const messages of [viMessages, enMessages]) {
    const activationCodes = messages.ActivationCodeBatches;
    for (const key of [
      "deleteBlockedDescription",
      "deleteBlockedPending",
      "deleteBlockedProtected",
      "deleteBlockedPrinting",
    ]) {
      assert.equal(typeof activationCodes[key], "string", key);
    }
  }
});
