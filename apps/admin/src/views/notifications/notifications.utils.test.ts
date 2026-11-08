import assert from "node:assert/strict";
import test from "node:test";
import type { NotificationSummary } from "@repo/shared";
import { getNotificationPresentation } from "./notifications.utils";

const messages: Record<string, string> = {
  "types.WARRANTY_ACTIVATION_REQUEST_CREATED": "Yêu cầu kích hoạt bảo hành mới",
  "systemMessages.WARRANTY_ACTIVATION_REQUEST_CREATED.title":
    "Yêu cầu kích hoạt bảo hành mới",
  "systemMessages.WARRANTY_ACTIVATION_REQUEST_CREATED.content":
    "Yêu cầu kích hoạt bảo hành {requestCode} đã được gửi.",
  "types.WARRANTY_CLAIM_STATUS_CHANGED": "Cập nhật trạng thái bảo hành",
  "systemMessages.WARRANTY_CLAIM_STATUS_CHANGED.title":
    "Trạng thái yêu cầu {claimCode} đã được cập nhật",
  "systemMessages.WARRANTY_CLAIM_STATUS_CHANGED.content":
    "Yêu cầu bảo hành {claimCode} đã chuyển từ {fromStatus} sang {toStatus}.",
  "claimStatuses.SUBMITTED": "Đã gửi",
  "claimStatuses.REVIEWING": "Đang xem xét",
};

function translate(key: string, values?: Record<string, string | number>) {
  return Object.entries(values ?? {}).reduce(
    (message, [name, value]) => message.replace(`{${name}}`, String(value)),
    messages[key] ?? key,
  );
}

function buildNotification(
  input: Partial<NotificationSummary> = {},
): NotificationSummary {
  return {
    id: "notification-1",
    title: "Stored fallback title",
    content: "Stored fallback content",
    type: "WARRANTY_ACTIVATION_REQUEST_CREATED",
    source: "SYSTEM",
    scope: "ROLE",
    deliveryStatus: "SENT",
    metadata: { requestCode: "WAR-20261026-0003" },
    scheduledAt: null,
    sentAt: "2026-10-26T09:08:00.000Z",
    createdById: null,
    createdAt: "2026-10-26T09:08:00.000Z",
    updatedAt: "2026-10-26T09:08:00.000Z",
    ...input,
  };
}

test("localizes a system notification from its type and metadata", () => {
  assert.deepEqual(
    getNotificationPresentation(buildNotification(), translate),
    {
      title: "Yêu cầu kích hoạt bảo hành mới",
      content: "Yêu cầu kích hoạt bảo hành WAR-20261026-0003 đã được gửi.",
      typeLabel: "Yêu cầu kích hoạt bảo hành mới",
    },
  );
});

test("preserves admin-authored notification copy", () => {
  assert.deepEqual(
    getNotificationPresentation(
      buildNotification({
        source: "ADMIN",
        title: "Bảo trì tối nay",
        content: "Hệ thống tạm dừng lúc 22:00.",
        type: "ANNOUNCEMENT",
      }),
      translate,
    ),
    {
      title: "Bảo trì tối nay",
      content: "Hệ thống tạm dừng lúc 22:00.",
      typeLabel: "Announcement",
    },
  );
});

test("formats an unknown notification type without calling a missing translation", () => {
  const strictTranslate = Object.assign(
    (key: string) => {
      throw new Error(`Missing translation: ${key}`);
    },
    { has: () => false },
  );

  assert.deepEqual(
    getNotificationPresentation(
      buildNotification({
        source: "ADMIN",
        type: "SERVICE_CENTER_ASSIGNMENT_UPDATED",
      }),
      strictTranslate,
    ),
    {
      title: "Stored fallback title",
      content: "Stored fallback content",
      typeLabel: "Service Center Assignment Updated",
    },
  );
});

test("falls back to stored copy when system metadata is incomplete", () => {
  assert.deepEqual(
    getNotificationPresentation(
      buildNotification({ metadata: null }),
      translate,
    ),
    {
      title: "Stored fallback title",
      content: "Stored fallback content",
      typeLabel: "Yêu cầu kích hoạt bảo hành mới",
    },
  );
});

test("localizes warranty claim statuses embedded in system content", () => {
  assert.deepEqual(
    getNotificationPresentation(
      buildNotification({
        type: "WARRANTY_CLAIM_STATUS_CHANGED",
        metadata: {
          claimCode: "CLM-2026-ABC123",
          fromStatus: "SUBMITTED",
          toStatus: "REVIEWING",
        },
      }),
      translate,
    ),
    {
      title: "Trạng thái yêu cầu CLM-2026-ABC123 đã được cập nhật",
      content:
        "Yêu cầu bảo hành CLM-2026-ABC123 đã chuyển từ Đã gửi sang Đang xem xét.",
      typeLabel: "Cập nhật trạng thái bảo hành",
    },
  );
});
