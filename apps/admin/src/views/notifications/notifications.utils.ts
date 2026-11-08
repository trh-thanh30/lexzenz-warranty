import type { NotificationSummary } from "@repo/shared";
import { NOTIFICATION_TYPES } from "@repo/shared/constants";
import type { NotificationCenterTab } from "./notifications.types";

type NotificationTranslator = {
  (key: string, values?: Record<string, string | number>): string;
  has?: (key: string) => boolean;
};

export type NotificationPresentation = {
  content: string;
  title: string;
  typeLabel: string;
};

export function resolveNotificationCenterTab(
  selectedTab: NotificationCenterTab | null,
  canViewAdmin: boolean,
): NotificationCenterTab {
  if (!canViewAdmin) return "mine";
  return selectedTab ?? "admin";
}

export function formatNotificationType(value: string) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function getNotificationTypeLabel(
  type: string,
  translate: NotificationTranslator,
) {
  const key = `types.${type}`;
  return translateOrFallback(translate, key, formatNotificationType(type));
}

export function getNotificationPresentation(
  notification: NotificationSummary,
  translate: NotificationTranslator,
): NotificationPresentation {
  const fallback = {
    content: notification.content,
    title: notification.title,
    typeLabel: getNotificationTypeLabel(notification.type, translate),
  };

  if (notification.source !== "SYSTEM") return fallback;

  const values = getSystemNotificationValues(notification, translate);
  if (!values) return fallback;

  const titleKey = `systemMessages.${notification.type}.title`;
  const contentKey = `systemMessages.${notification.type}.content`;
  const title = translateOrFallback(
    translate,
    titleKey,
    notification.title,
    values,
  );
  const content = translateOrFallback(
    translate,
    contentKey,
    notification.content,
    values,
  );

  return {
    content,
    title,
    typeLabel: fallback.typeLabel,
  };
}

function getSystemNotificationValues(
  notification: NotificationSummary,
  translate: NotificationTranslator,
): Record<string, string> | null {
  const metadata = notification.metadata;
  if (!metadata) return null;

  switch (notification.type) {
    case NOTIFICATION_TYPES.WARRANTY_ACTIVATION_REQUEST_CREATED:
      return pickRequiredStrings(metadata, ["requestCode"]);
    case NOTIFICATION_TYPES.WARRANTY_CLAIM_CREATED:
    case NOTIFICATION_TYPES.WARRANTY_CLAIM_ASSIGNED_SERVICE_CENTER:
    case NOTIFICATION_TYPES.WARRANTY_CLAIM_SLA_BREACHED:
      return pickRequiredStrings(metadata, ["claimCode"]);
    case NOTIFICATION_TYPES.WARRANTY_CLAIM_STATUS_CHANGED: {
      const values = pickRequiredStrings(metadata, [
        "claimCode",
        "fromStatus",
        "toStatus",
      ]);
      if (!values) return null;
      const fromStatus = values.fromStatus;
      const toStatus = values.toStatus;
      if (!fromStatus || !toStatus) return null;

      return {
        ...values,
        fromStatus: translateClaimStatus(fromStatus, translate),
        toStatus: translateClaimStatus(toStatus, translate),
      };
    }
    case NOTIFICATION_TYPES.CONTACT_SUBMISSION_CREATED:
      return pickRequiredStrings(metadata, ["fullName"]);
    default:
      return null;
  }
}

function translateClaimStatus(
  status: string,
  translate: NotificationTranslator,
) {
  const key = `claimStatuses.${status}`;
  return translateOrFallback(translate, key, formatNotificationType(status));
}

function translateOrFallback(
  translate: NotificationTranslator,
  key: string,
  fallback: string,
  values?: Record<string, string | number>,
) {
  if (translate.has && !translate.has(key)) return fallback;

  try {
    const translated = translate(key, values);
    return translated === key ? fallback : translated;
  } catch {
    return fallback;
  }
}

function pickRequiredStrings(
  metadata: Record<string, unknown>,
  keys: string[],
) {
  const values: Record<string, string> = {};
  for (const key of keys) {
    const value = metadata[key];
    if (typeof value !== "string" || !value.trim()) return null;
    values[key] = value;
  }
  return values;
}
