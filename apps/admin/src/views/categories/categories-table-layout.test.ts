import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const tableSource = new URL(
  "./components/categories-table.tsx",
  import.meta.url,
);

test("category table does not render the category-code column", async () => {
  const source = await readFile(tableSource, "utf8");

  assert.doesNotMatch(source, /<TableHead>\{t\("code"\)\}<\/TableHead>/);
  assert.doesNotMatch(source, /getCategoryDisplayCode/);
  assert.doesNotMatch(source, /label=\{t\("code"\)\}/);
});

test("root categories without children do not reserve tree-icon spacing", async () => {
  const source = await readFile(tableSource, "utf8");

  assert.match(source, /\) : depth > 0 \? \(/);
  assert.match(source, /<CornerDownRight/);
  assert.doesNotMatch(
    source,
    /\) : \(\s*<span className="flex size-8 shrink-0 items-center justify-center">/,
  );
});
