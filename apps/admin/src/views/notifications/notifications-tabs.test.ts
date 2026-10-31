import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { resolveNotificationCenterTab } from "./notifications.utils";

test("defaults authorized users to the admin notification list", () => {
  assert.equal(resolveNotificationCenterTab(null, true), "admin");
});

test("defaults other users to their own notifications", () => {
  assert.equal(resolveNotificationCenterTab(null, false), "mine");
  assert.equal(resolveNotificationCenterTab("admin", false), "mine");
});

test("places the admin tab before the personal tab", () => {
  const source = readFileSync(
    new URL("./components/notifications-directory-card.tsx", import.meta.url),
    "utf8",
  );

  assert.ok(
    source.indexOf('value="admin"') < source.indexOf('value="mine"'),
    "admin tab must render before personal notifications",
  );
});
