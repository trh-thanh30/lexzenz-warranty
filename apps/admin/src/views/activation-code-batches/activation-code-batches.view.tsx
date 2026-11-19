"use client";

import { ImportExportMenu } from "@/src/components/common";
import { PageHeader } from "@/src/components/common/page-header";
import { SelectControl } from "@/src/components/common/select-control";
import { StatePanel } from "@/src/components/common/state-panel";
import { PermissionGuard } from "@/src/components/permission-guard";
import { usePermissions } from "@/src/hooks/use-permissions";
import { useToast } from "@/src/hooks/use-toast";
import { getLocalizedApiError } from "@/src/lib/localized-api-error.utils";
import { activationCodesService } from "@/src/services/activation-codes/activation-codes.service";
import {
  MAX_ACTIVATION_CODE_PREFIX_LENGTH,
  MAX_ACTIVATION_CODES_PER_BATCH,
  MIN_ACTIVATION_CODE_PREFIX_LENGTH,
  MIN_ACTIVATION_CODES_PER_BATCH,
  PERMISSIONS,
} from "@repo/shared/constants";
import { ACTIVATION_CODE_PREFIX_PATTERN } from "@repo/shared/utils";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Skeleton,
} from "@repo/ui";
import { PaginationControls } from "@repo/ui/pagination-controls";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  FileText,
  KeyRound,
  Plus,
  Search,
  Settings2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { ACTIVATION_CODE_BATCH_STATUSES } from "./activation-code-batches.constants";
import { ActivationCodeBatchesTable } from "./components/activation-code-batches-table";
import { ActivationCodePrintJobsDialog } from "./components/activation-code-print-jobs-panel";
import { useActivationCodeBatches } from "./hooks/use-activation-code-batches";
import { useActivationCodePrintJobs } from "./hooks/use-activation-code-print-jobs";

export function ActivationCodeBatchesView() {
  const t = useTranslations("ActivationCodeBatches");
  const tApiErrors = useTranslations("ApiErrors");
  const directory = useActivationCodeBatches();
  const printJobs = useActivationCodePrintJobs();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canConfigurePolicy = hasPermission(PERMISSIONS.SYSTEM_CONFIG_VIEW);
  const canPrint = hasPermission(PERMISSIONS.ACTIVATION_CODE_BATCH_PRINT);
  const canExtend = hasPermission(PERMISSIONS.ACTIVATION_CODE_BATCH_EXTEND);
  const [isPrintJobsOpen, setPrintJobsOpen] = useState(false);
  const data = directory.query.data;
  const creationPolicy = directory.creationPolicyQuery.data;
  const updateMutation = useMutation({
    mutationFn: ({
      batchId,
      batchName,
      prefix,
    }: {
      batchId: string;
      batchName: string;
      prefix: string;
    }) => activationCodesService.updateBatch(batchId, { batchName, prefix }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["activation-code-batches"],
      });
      toast.success(t("updated"));
    },
    onError: (error) =>
      toast.error(
        getLocalizedApiError(error, t, {
          apiErrors: tApiErrors,
          fallbackKey: "updateError",
        }),
      ),
  });

  return (
    <PermissionGuard permissions={[PERMISSIONS.ACTIVATION_CODE_BATCH_VIEW]}>
      <div className="space-y-6">
        <PageHeader
          actions={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <ImportExportMenu
                disabled={directory.exportMutation.isPending}
                labels={{
                  exportAll: t("excel.exportAll"),
                  title: t("excel.title"),
                }}
                onExportAll={() => {
                  directory.exportMutation.mutate();
                }}
              />
              {canConfigurePolicy ? (
                <Button asChild size="md" variant="outline">
                  <Link href="/settings/activation-code-policy">
                    <Settings2 className="size-4" />
                    {t("settings")}
                  </Link>
                </Button>
              ) : null}
              {canPrint ? (
                <Button
                  onClick={() => setPrintJobsOpen(true)}
                  size="md"
                  variant="outline"
                >
                  <FileText className="size-4" />
                  {t("openPrintJobs", { count: printJobs.jobs.length })}
                </Button>
              ) : null}
              {directory.canCreate ? (
                <Button size="md" onClick={() => directory.setCreateOpen(true)}>
                  <Plus className="size-4" />
                  {t("create")}
                </Button>
              ) : null}
            </div>
          }
          description={t("description")}
          eyebrow={t("eyebrow")}
          title={t("title")}
        />
        <Dialog
          onOpenChange={(open) => {
            if (!directory.createMutation.isPending) {
              directory.setCreateOpen(open);
            }
          }}
          open={directory.isCreateOpen}
        >
          <DialogContent className="space-y-5 sm:max-w-lg">
            <div className="space-y-1.5">
              <DialogTitle className="text-lg font-semibold text-slate-950 dark:text-slate-50">
                {t("createTitle")}
              </DialogTitle>
              <DialogDescription className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                {t("genericPoolDescription")}
              </DialogDescription>
            </div>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void directory.createMutation
                  .mutateAsync()
                  .then(() => toast.success(t("created")))
                  .catch(() => toast.error(t("createError")));
              }}
            >
              <label className="block space-y-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                {t("batchNameLabel")}
                <Input
                  maxLength={120}
                  onChange={(event) =>
                    directory.setBatchName(event.target.value)
                  }
                  placeholder={t("batchNamePlaceholder")}
                  value={directory.batchName}
                />
              </label>
              <label className="block space-y-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                {t("prefixLabel")}
                <Input
                  autoComplete="off"
                  maxLength={MAX_ACTIVATION_CODE_PREFIX_LENGTH}
                  minLength={MIN_ACTIVATION_CODE_PREFIX_LENGTH}
                  onChange={(event) =>
                    directory.setPrefix(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, MAX_ACTIVATION_CODE_PREFIX_LENGTH),
                    )
                  }
                  pattern={ACTIVATION_CODE_PREFIX_PATTERN.source}
                  placeholder={t("prefixPlaceholder")}
                  required
                  value={directory.prefix}
                />
                <span className="block text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">
                  {t("prefixDescription", {
                    code: `${directory.prefix || "SP"}-7BW2K9...`,
                  })}
                </span>
              </label>
              <label className="block space-y-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                {t("quantityLabel")}
                <Input
                  autoFocus
                  inputMode="numeric"
                  max={
                    creationPolicy?.maxBatchQuantity ??
                    MAX_ACTIVATION_CODES_PER_BATCH
                  }
                  min={
                    creationPolicy?.minBatchQuantity ??
                    MIN_ACTIVATION_CODES_PER_BATCH
                  }
                  onChange={(event) =>
                    directory.setQuantity(event.target.value)
                  }
                  placeholder={t("quantityPlaceholder")}
                  type="number"
                  value={directory.quantity}
                />
                <span className="block text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">
                  {creationPolicy
                    ? t("quantityDescription", {
                        default: creationPolicy.defaultBatchQuantity,
                        min: creationPolicy.minBatchQuantity,
                        max: creationPolicy.maxBatchQuantity,
                      })
                    : directory.creationPolicyQuery.isError
                      ? t("quantityPolicyError")
                      : t("quantityPolicyLoading")}
                </span>
              </label>
              <div className="flex justify-end gap-2">
                <Button
                  disabled={directory.createMutation.isPending}
                  onClick={() => directory.setCreateOpen(false)}
                  type="button"
                  variant="secondary"
                >
                  {t("cancel")}
                </Button>
                <Button
                  disabled={directory.createMutation.isPending}
                  type="submit"
                >
                  {t("createSubmit")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        <ActivationCodePrintJobsDialog
          jobs={printJobs.jobs}
          onDismiss={printJobs.remove}
          onOpenChange={setPrintJobsOpen}
          open={isPrintJobsOpen}
        />
        <Card>
          <CardHeader className="gap-4">
            <div>
              <CardTitle>{t("directoryTitle")}</CardTitle>
              <CardDescription className="mt-1.5">
                {t("directoryDescription")}
              </CardDescription>
            </div>
            <div
              className={
                directory.canDelete
                  ? "grid grid-cols-1 gap-3 md:grid-cols-3"
                  : "grid grid-cols-1 gap-3 md:grid-cols-2"
              }
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  aria-label={t("searchLabel")}
                  className="pl-9"
                  onChange={(event) => directory.setSearch(event.target.value)}
                  placeholder={t("searchPlaceholder")}
                  value={directory.search}
                />
              </div>
              <SelectControl
                aria-label={t("statusLabel")}
                onValueChange={(value) =>
                  directory.setStatus(value as typeof directory.status)
                }
                options={[
                  { label: t("allStatuses"), value: "" },
                  ...ACTIVATION_CODE_BATCH_STATUSES.map((value) => ({
                    label: t(`statuses.${value}`),
                    value,
                  })),
                ]}
                value={directory.status}
              />
              {directory.canDelete ? (
                <SelectControl
                  aria-label={t("deletionStatusLabel")}
                  onValueChange={(value) =>
                    directory.setDeletionStatus(
                      value as typeof directory.deletionStatus,
                    )
                  }
                  options={(["ACTIVE", "DELETED", "ALL"] as const).map(
                    (value) => ({
                      label: t(`deletionStatuses.${value}`),
                      value,
                    }),
                  )}
                  value={directory.deletionStatus}
                />
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="px-3 sm:px-6">
            {directory.query.isPending ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }, (_, index) => (
                  <Skeleton className="h-14 w-full" key={index} />
                ))}
              </div>
            ) : directory.query.isError ? (
              <StatePanel
                description={t("errorDescription")}
                action={
                  <Button
                    onClick={() => void directory.query.refetch()}
                    size="sm"
                  >
                    {t("retry")}
                  </Button>
                }
                icon={AlertCircle}
                title={t("retry")}
              />
            ) : data?.items.length ? (
              <div
                className="scroll-mt-24"
                id="activation-code-batches-directory-results"
              >
                <ActivationCodeBatchesTable
                  canExtend={canExtend}
                  canPrint={canPrint}
                  canRevoke={directory.canRevoke}
                  canDelete={directory.canDelete}
                  items={data.items}
                  onJobRequested={printJobs.add}
                  onRevoke={async (batch, scope) => {
                    try {
                      const result = await directory.revokeMutation.mutateAsync(
                        { batchId: batch.id, scope },
                      );
                      toast.success(
                        t("revoked", { count: result.revokedCount }),
                      );
                    } catch (error) {
                      toast.error(
                        getLocalizedApiError(error, t, {
                          apiErrors: tApiErrors,
                          fallbackKey: "revokeError",
                        }),
                      );
                      throw error;
                    }
                  }}
                  onUpdate={async (batch, values) => {
                    await updateMutation.mutateAsync({
                      batchId: batch.id,
                      ...values,
                    });
                  }}
                  onExtend={async (_batch, result) => {
                    await queryClient.invalidateQueries({
                      queryKey: ["activation-code-batches"],
                    });
                    const skipped =
                      result.skipped.activated +
                      result.skipped.revoked +
                      result.skipped.expired;
                    toast.success(
                      t("extendedSummary", {
                        activated: result.skipped.activated,
                        expired: result.skipped.expired,
                        extended: result.extendedCount,
                        revoked: result.skipped.revoked,
                        skipped,
                      }),
                    );
                  }}
                  onDelete={async (batch) => {
                    try {
                      const result = await directory.deleteMutation.mutateAsync(
                        batch.id,
                      );
                      toast.success(
                        t("deleted", { count: result.revokedCount }),
                      );
                    } catch (error) {
                      toast.error(
                        getLocalizedApiError(error, t, {
                          apiErrors: tApiErrors,
                          fallbackKey: "deleteError",
                        }),
                      );
                      throw error;
                    }
                  }}
                  onRestore={async (batch) => {
                    try {
                      await directory.restoreMutation.mutateAsync(batch.id);
                      toast.success(t("restored"));
                    } catch (error) {
                      toast.error(
                        getLocalizedApiError(error, t, {
                          apiErrors: tApiErrors,
                          fallbackKey: "restoreError",
                        }),
                      );
                      throw error;
                    }
                  }}
                />
                <PaginationControls
                  nextLabel={t("next")}
                  onPageChange={directory.setPage}
                  onPageSizeChange={directory.setPageSize}
                  page={data.meta.page}
                  pageSize={directory.pageSize}
                  pageSizeLabel={t("pageSize")}
                  previousLabel={t("previous")}
                  scrollTargetId="activation-code-batches-directory-results"
                  summary={t("pagination", {
                    page: data.meta.page,
                    total: data.meta.total,
                    totalPages: Math.max(data.meta.totalPages, 1),
                  })}
                  totalPages={data.meta.totalPages}
                />
              </div>
            ) : (
              <StatePanel
                description={t("emptyDescription")}
                icon={KeyRound}
                title={t("emptyTitle")}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </PermissionGuard>
  );
}
