import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { NOTIFICATION_TYPES } from "@repo/shared/constants";

const structuredSystemTypes = [
  NOTIFICATION_TYPES.WARRANTY_ACTIVATION_REQUEST_CREATED,
  NOTIFICATION_TYPES.WARRANTY_CLAIM_CREATED,
  NOTIFICATION_TYPES.WARRANTY_CLAIM_STATUS_CHANGED,
  NOTIFICATION_TYPES.WARRANTY_CLAIM_ASSIGNED_SERVICE_CENTER,
  NOTIFICATION_TYPES.WARRANTY_CLAIM_SLA_BREACHED,
  NOTIFICATION_TYPES.CONTACT_SUBMISSION_CREATED,
];

const legacySeedTypes = [
  "WARRANTY_CLAIM_ASSIGNED",
  "SERVICE_CENTER_ASSIGNMENT_UPDATED",
  "SYSTEM_MAINTENANCE",
];

for (const locale of ["vi", "en"]) {
  test(`notification copy is complete for the ${locale} locale`, () => {
    const messages = JSON.parse(
      readFileSync(
        new URL(`../../messages/${locale}.json`, import.meta.url),
        "utf8",
      ),
    ) as {
      Notifications?: {
        claimStatuses?: Record<string, string>;
        systemMessages?: Record<string, { content?: string; title?: string }>;
        types?: Record<string, string>;
      };
    };
    const notifications = messages.Notifications;
    assert.ok(notifications, `${locale} is missing Notifications`);

    for (const type of Object.values(NOTIFICATION_TYPES)) {
      assert.ok(
        notifications.types?.[type],
        `${locale} is missing Notifications.types.${type}`,
      );
    }

    for (const type of legacySeedTypes) {
      assert.ok(
        notifications.types?.[type],
        `${locale} is missing Notifications.types.${type}`,
      );
    }

    for (const type of structuredSystemTypes) {
      assert.ok(
        notifications.systemMessages?.[type]?.title,
        `${locale} is missing the title for ${type}`,
      );
      assert.ok(
        notifications.systemMessages?.[type]?.content,
        `${locale} is missing the content for ${type}`,
      );
    }

    for (const status of [
      "SUBMITTED",
      "REVIEWING",
      "APPROVED",
      "REJECTED",
      "IN_REPAIR",
      "COMPLETED",
      "CANCELLED",
    ]) {
      assert.ok(
        notifications.claimStatuses?.[status],
        `${locale} is missing Notifications.claimStatuses.${status}`,
      );
    }
  });
}
