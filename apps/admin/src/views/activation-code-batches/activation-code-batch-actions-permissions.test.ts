import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("batch revoke and delete actions use independent permissions", async () => {
  const [hookSource, tableSource, viewSource] = await Promise.all([
    readFile(
      new URL("./hooks/use-activation-code-batches.ts", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL(
        "./components/activation-code-batches-table.tsx",
        import.meta.url,
      ),
      "utf8",
    ),
    readFile(
      new URL("./activation-code-batches.view.tsx", import.meta.url),
      "utf8",
    ),
  ]);

  assert.match(
    hookSource,
    /canRevoke = hasPermission\(PERMISSIONS\.ACTIVATION_CODE_BATCH_REVOKE\)/,
  );
  assert.match(
    hookSource,
    /canDelete = hasPermission\(PERMISSIONS\.ACTIVATION_CODE_BATCH_DELETE\)/,
  );
  assert.match(viewSource, /canRevoke=\{directory\.canRevoke\}/);
  assert.match(viewSource, /canDelete=\{directory\.canDelete\}/);
  assert.match(tableSource, /canRevokeAvailable/);
  assert.match(tableSource, /t\("revokeAction"\)/);
  assert.match(tableSource, /t\("deleteAction"\)/);
  assert.match(tableSource, /<ActivationCodeBatchRevokeDialog/);
  assert.match(tableSource, /<ActivationCodeBatchDeleteDialog/);
});
