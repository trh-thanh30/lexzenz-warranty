import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const routeLoadingSource = readFileSync(
  new URL("../../../app/[locale]/warranty/loading.tsx", import.meta.url),
  "utf8",
);
const loadingViewSource = readFileSync(
  new URL("./warranty-hub-loading.tsx", import.meta.url),
  "utf8",
);

test("warranty routes use a feature-specific loading skeleton", () => {
  assert.match(routeLoadingSource, /WarrantyHubLoading/);
  assert.match(routeLoadingSource, /return <WarrantyHubLoading \/>/);
  assert.match(loadingViewSource, /aria-busy="true"/);
  assert.match(loadingViewSource, /bg-deep-black/);
  assert.match(loadingViewSource, /sm:min-h-96/);
  assert.match(loadingViewSource, /sm:grid-cols-2/);
  assert.match(loadingViewSource, /lg:grid-cols-3/);
  assert.match(loadingViewSource, /Array\.from\(\{ length: 6 \}/);
  assert.match(loadingViewSource, /motion-reduce:animate-none/);
});
