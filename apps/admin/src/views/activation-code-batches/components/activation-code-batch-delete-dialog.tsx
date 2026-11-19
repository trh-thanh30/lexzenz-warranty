"use client";

import { ConfirmActionDialog } from "@/src/components/common/confirm-action-dialog";
import { activationCodesService } from "@/src/services/activation-codes/activation-codes.service";
import type { ActivationCodeBatchListItem } from "@/src/services/activation-codes/activation-code-batches.types";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

type Props = {
  batch: ActivationCodeBatchListItem;
  isDeleting: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function ActivationCodeBatchDeleteDialog({
  batch,
  isDeleting,
  onConfirm,
  onOpenChange,
  open,
}: Props) {
  const t = useTranslations("ActivationCodeBatches");
  const preview = useQuery({
    enabled: open,
    queryFn: () => activationCodesService.getBatchDeletePreview(batch.id),
    queryKey: ["activation-code-batches", batch.id, "delete-preview"],
  });
  const data = preview.data;
  const blockers = data
    ? [
        data.pendingApprovalCount > 0
          ? t("deleteBlockedPending", { count: data.pendingApprovalCount })
          : null,
        data.protectedAvailableCount > 0
          ? t("deleteBlockedProtected", {
              count: data.protectedAvailableCount,
            })
          : null,
        data.runningPrintJobCount > 0
          ? t("deleteBlockedPrinting", { count: data.runningPrintJobCount })
          : null,
      ].filter((reason): reason is string => Boolean(reason))
    : [];
  const description = preview.isPending
    ? t("deletePreviewLoading")
    : preview.isError
      ? t("deletePreviewError")
      : data?.canDelete
        ? t("deleteDescription", {
            activated: data.activatedCount,
            name: batch.batchName,
            revocable: data.revocableCount,
          })
        : t("deleteBlockedDescription", {
            activated: data?.activatedCount ?? 0,
            name: batch.batchName,
            reasons: blockers.join(" "),
            revocable: data?.revocableCount ?? 0,
          });

  return (
    <ConfirmActionDialog
      cancelLabel={t("cancel")}
      confirmDisabled={!data?.canDelete || preview.isError}
      confirmLabel={t("deleteConfirm")}
      description={description}
      isLoading={isDeleting || preview.isPending}
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      open={open}
      title={t("deleteTitle")}
      variant="destructive"
    />
  );
}
