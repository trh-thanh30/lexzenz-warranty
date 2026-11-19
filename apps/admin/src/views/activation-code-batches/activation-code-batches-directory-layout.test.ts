import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("activation-code batch directory matches the shared two-row filter layout", async () => {
  const viewSource = await readFile(
    new URL("./activation-code-batches.view.tsx", import.meta.url),
    "utf8",
  );

  assert.match(viewSource, /<CardHeader className="gap-4">/);
  assert.match(viewSource, /grid grid-cols-1 gap-3 md:grid-cols-3/);
  assert.match(viewSource, /<Search[\s\S]*className="pl-9"/);
});

test("activation-code batch page size controls the API query", async () => {
  const [hookSource, viewSource] = await Promise.all([
    readFile(
      new URL("./hooks/use-activation-code-batches.ts", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("./activation-code-batches.view.tsx", import.meta.url),
      "utf8",
    ),
  ]);

  assert.match(hookSource, /limit: pageSize/);
  assert.match(hookSource, /pageSize, status/);
  assert.match(hookSource, /setPageSize: \(value: number\)/);
  assert.doesNotMatch(hookSource, /limit: 20/);
  assert.match(viewSource, /onPageSizeChange=\{directory\.setPageSize\}/);
  assert.match(viewSource, /pageSize=\{directory\.pageSize\}/);
  assert.match(viewSource, /pageSizeLabel=\{t\("pageSize"\)\}/);
});
