import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const formSource = readFileSync(
  new URL("./components/staff-account-form.tsx", import.meta.url),
  "utf8",
);
const tableSource = readFileSync(
  new URL("./components/staff-table.tsx", import.meta.url),
  "utf8",
);

test("staff edit form only exposes the admin role switch to admins", () => {
  assert.match(formSource, /currentUser\?\.role === "admin"/);
  assert.match(formSource, /name="role"/);
  assert.match(formSource, /checked=\{field\.value === "ADMIN"\}/);
  assert.match(
    formSource,
    /field\.onChange\(checked \? "ADMIN" : "MODERATOR"\)/,
  );
});

test("staff table displays role in a dedicated localized column", () => {
  assert.match(tableSource, /sortBy="role"/);
  assert.match(tableSource, /\{t\("role"\)\}/);
  assert.match(tableSource, /<StaffRoleBadge role=\{user\.role\} \/>/);
});
