"use client";

import { EntityQueryState } from "@/src/components/common/entity-query-state";
import { FormPageShell } from "@/src/components/common/form-page-shell";
import { PermissionGuard } from "@/src/components/permission-guard";
import { usePermissions } from "@/src/hooks/use-permissions";
import { useToast } from "@/src/hooks/use-toast";
import {
  useResendWarrantyActivationRequestCertificateEmail,
  useWarrantyActivationRequest,
} from "@/src/hooks/use-warranty-activation-requests";
import { Link } from "@/src/i18n/navigation";
import { getLocalizedApiError } from "@/src/lib/localized-api-error.utils";
import { warrantyActivationRequestsService } from "@/src/services/warranty-activation-requests/warranty-activation-requests.service";
import { PERMISSIONS } from "@repo/shared/constants";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import {
  CheckCircle2,
  Ban,
  Download,
  FileSearch,
  FileText,
  Loader2,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ReviewWarrantyActivationRequestDialog } from "./components/review-warranty-activation-request-dialog";
import { WarrantyActivationRequestLifecycleDialog } from "./components/warranty-activation-request-lifecycle-dialog";
import {
  WarrantyActivationRequestDetailCard,
  WarrantyActivationRequestDetailSkeleton,
} from "./components/warranty-activation-request-detail-card";
import { useWarrantyActivationRequestActions } from "./hooks/use-warranty-activation-request-actions";

type WarrantyActivationRequestDetailViewProps = {
  requestId: string;
};

export function WarrantyActivationRequestDetailView({
  requestId,
}: WarrantyActivationRequestDetailViewProps) {
  const t = useTranslations("WarrantyActivationRequestsAdmin");
  const tApiErrors = useTranslations("ApiErrors");
  const { hasPermission } = usePermissions();
  const toast = useToast();
  const [isRetryingCertificate, setIsRetryingCertificate] = useState(false);
  const requestQuery = useWarrantyActivationRequest(requestId);
  const resendCertificateEmailMutation =
    useResendWarrantyActivationRequestCertificateEmail(requestId);
  const actions = useWarrantyActivationRequestActions();
  const request = requestQuery.data;
  const activationCodeReviewable =
    !request?.activationCode ||
    request.activationCode.status === "AVAILABLE" ||
    request.activationCode.status === "PENDING_APPROVAL";
  const canReview =
    Boolean(request) &&
    (request?.status === "PENDING" || request?.status === "APPROVED") &&
    activationCodeReviewable &&
    hasPermission(PERMISSIONS.WARRANTY_UPDATE);
  const canEdit =
    request?.status === "PENDING" && hasPermission(PERMISSIONS.WARRANTY_UPDATE);
  const approveLabel =
    request?.status === "APPROVED" ? t("activate") : t("approve");
  const canResendCertificateEmail =
    request?.status === "ACTIVATED" &&
    (request.certificate?.status === "GENERATED" ||
      request.certificate?.status === "FAILED") &&
    Boolean(request?.certificate?.recipientEmail) &&
    hasPermission(PERMISSIONS.WARRANTY_UPDATE);
  const canUseCertificate =
    request?.certificate?.status === "GENERATED" &&
    Boolean(request.certificate.storageKey);
  const isCertificateOutdated =
    request?.certificate?.needsRegeneration ?? false;
  const isCertificateActionPending =
    actions.certificateActionRequestId === request?.id;
  const isViewingCertificate =
    isCertificateActionPending && actions.certificateAction === "view";
  const isDownloadingCertificate =
    isCertificateActionPending && actions.certificateAction === "download";
  const canRetryCertificate =
    request?.status === "ACTIVATED" &&
    (!request.certificate ||
      request.certificate.status !== "GENERATED" ||
      !request.certificate.storageKey ||
      request.certificate?.needsRegeneration) &&
    hasPermission(PERMISSIONS.WARRANTY_UPDATE);
  const canCancel =
    Boolean(request) &&
    !request?.deletedAt &&
    ["PENDING", "APPROVED", "ACTIVATED"].includes(request?.status ?? "") &&
    hasPermission(PERMISSIONS.WARRANTY_ACTIVATION_REQUEST_CANCEL) &&
    (request?.status !== "ACTIVATED" ||
      hasPermission(PERMISSIONS.WARRANTY_VOID));
  const canDelete =
    Boolean(request) &&
    !request?.deletedAt &&
    ["REJECTED", "CANCELLED"].includes(request?.status ?? "") &&
    hasPermission(PERMISSIONS.WARRANTY_ACTIVATION_REQUEST_DELETE);
  const canRestore =
    Boolean(request?.deletedAt) &&
    hasPermission(PERMISSIONS.WARRANTY_ACTIVATION_REQUEST_RESTORE);

  async function resendCertificateEmail() {
    try {
      await resendCertificateEmailMutation.mutateAsync();
      toast.success(t("resentCertificateEmail"));
    } catch (error) {
      toast.error(
        getLocalizedApiError(error, t, {
          apiErrors: tApiErrors,
          fallbackKey: "resendCertificateEmailError",
        }),
      );
    }
  }

  async function retryCertificate() {
    try {
      setIsRetryingCertificate(true);
      const result =
        await warrantyActivationRequestsService.retryWarrantyActivationRequestCertificate(
          requestId,
        );
      await requestQuery.refetch();
      if (
        result.certificate?.status === "GENERATED" &&
        result.certificate.storageKey
      ) {
        toast.success(
          t(
            isCertificateOutdated
              ? "refreshedCertificate"
              : "retriedCertificate",
          ),
        );
      } else {
        toast.error(t("retryCertificateError"));
      }
    } catch {
      toast.error(t("retryCertificateError"));
      void requestQuery.refetch();
    } finally {
      setIsRetryingCertificate(false);
    }
  }
  return (
    <PermissionGuard permissions={[PERMISSIONS.WARRANTY_VIEW]}>
      <FormPageShell
        backHref="/warranty-activation-requests"
        backLabel={t("backToDirectory")}
        description={t("detailDescription")}
        descriptionAccessory={
          (canEdit ||
            canReview ||
            canCancel ||
            canDelete ||
            canRestore ||
            canResendCertificateEmail ||
            canUseCertificate ||
            canRetryCertificate) &&
          request ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end xl:grid xl:grid-cols-2">
              {canUseCertificate ? (
                <>
                  <Button
                    className="w-full sm:w-auto"
                    disabled={isViewingCertificate}
                    onClick={() => {
                      void actions.viewCertificate(request);
                    }}
                    type="button"
                    variant="secondary"
                  >
                    {isViewingCertificate ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <FileText className="size-4" />
                    )}
                    {isViewingCertificate
                      ? t("loadingCertificate")
                      : t("viewCertificate")}
                  </Button>
                  <Button
                    className="w-full sm:w-auto"
                    disabled={isDownloadingCertificate}
                    onClick={() => {
                      void actions.downloadCertificate(request);
                    }}
                    type="button"
                    variant="secondary"
                  >
                    {isDownloadingCertificate ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Download className="size-4" />
                    )}
                    {isDownloadingCertificate
                      ? t("loadingCertificate")
                      : t("downloadCertificate")}
                  </Button>
                </>
              ) : null}
              {canRetryCertificate ? (
                <div className="flex w-full flex-col gap-1 sm:w-auto">
                  <Button
                    className="w-full sm:w-auto"
                    disabled={
                      isRetryingCertificate ||
                      resendCertificateEmailMutation.isPending
                    }
                    onClick={() => {
                      void retryCertificate();
                    }}
                    type="button"
                    variant="secondary"
                  >
                    <RotateCcw className="size-4" />
                    {isRetryingCertificate
                      ? t("retryingCertificate")
                      : isCertificateOutdated
                        ? t("refreshCertificate")
                        : t("retryCertificate")}
                  </Button>
                  {isCertificateOutdated ? (
                    <p className="max-w-72 text-xs text-slate-500 dark:text-slate-400">
                      {t("refreshCertificateHint")}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {canResendCertificateEmail ? (
                <div className="flex flex-col gap-1">
                  <Button
                    className="w-full sm:w-auto"
                    disabled={
                      resendCertificateEmailMutation.isPending ||
                      isRetryingCertificate ||
                      request.certificate?.emailStatus === "QUEUED"
                    }
                    title={
                      !canUseCertificate ? t("resendWithoutPdfHint") : undefined
                    }
                    onClick={() => {
                      void resendCertificateEmail();
                    }}
                    type="button"
                    variant="secondary"
                  >
                    <Send className="size-4" />
                    {resendCertificateEmailMutation.isPending ||
                    request.certificate?.emailStatus === "QUEUED"
                      ? t("resendingCertificateEmail")
                      : t(
                          canUseCertificate
                            ? "resendCertificateEmail"
                            : "resendConfirmationEmail",
                        )}
                  </Button>
                  {!canUseCertificate ? (
                    <p className="text-xs text-slate-500">
                      {t("resendWithoutPdfHint")}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {canEdit || canReview || canCancel || canDelete || canRestore ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      className="w-full sm:w-auto"
                      type="button"
                      variant="secondary"
                    >
                      <MoreHorizontal className="size-4" />
                      {t("actions")}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canEdit ? (
                      <DropdownMenuItem asChild>
                        <Link
                          href={`/warranty-activation-requests/${request.id}/edit`}
                        >
                          <Pencil className="mr-2 size-4" />
                          {t("edit")}
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    {canEdit && canReview ? <DropdownMenuSeparator /> : null}
                    {canReview ? (
                      <DropdownMenuItem
                        onSelect={() => actions.openAction(request, "approve")}
                      >
                        <CheckCircle2 className="mr-2 size-4" />
                        {approveLabel}
                      </DropdownMenuItem>
                    ) : null}
                    {request.status === "PENDING" && canReview ? (
                      <DropdownMenuItem
                        onSelect={() => actions.openAction(request, "reject")}
                      >
                        <XCircle className="mr-2 size-4" />
                        {t("reject")}
                      </DropdownMenuItem>
                    ) : null}
                    {canCancel || canDelete || canRestore ? (
                      <DropdownMenuSeparator />
                    ) : null}
                    {canCancel ? (
                      <DropdownMenuItem
                        onSelect={() => actions.openAction(request, "cancel")}
                      >
                        <Ban className="mr-2 size-4" />
                        {request.status === "ACTIVATED"
                          ? t("cancelActivation")
                          : t("cancelRequest")}
                      </DropdownMenuItem>
                    ) : null}
                    {canDelete ? (
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => actions.openAction(request, "delete")}
                      >
                        <Trash2 className="mr-2 size-4" />
                        {t("deleteRequest")}
                      </DropdownMenuItem>
                    ) : null}
                    {canRestore ? (
                      <DropdownMenuItem
                        onSelect={() => actions.openAction(request, "restore")}
                      >
                        <RotateCcw className="mr-2 size-4" />
                        {t("restoreRequest")}
                      </DropdownMenuItem>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          ) : null
        }
        eyebrow={t("eyebrow")}
        maxWidthClassName="max-w-5xl"
        title={request?.requestCode ?? t("detailTitle")}
      >
        {requestQuery.isLoading ? (
          <WarrantyActivationRequestDetailSkeleton />
        ) : requestQuery.isError || !request ? (
          <EntityQueryState
            error={requestQuery.error}
            action={
              <Button
                onClick={() => {
                  void requestQuery.refetch();
                }}
                variant="secondary"
              >
                {t("tryAgain")}
              </Button>
            }
            description={t("loadErrorDescription")}
            icon={FileSearch}
            title={t("loadErrorTitle")}
          />
        ) : (
          <WarrantyActivationRequestDetailCard request={request} />
        )}

        <ReviewWarrantyActivationRequestDialog
          action={actions.activeAction === "reject" ? "reject" : "approve"}
          isReviewing={actions.isReviewing}
          onConfirm={(body) => {
            void actions.review(body);
          }}
          onOpenChange={(open) => {
            if (!open) actions.closeAction();
          }}
          open={
            actions.activeAction === "approve" ||
            actions.activeAction === "reject"
          }
          request={actions.selectedRequest}
        />
        <WarrantyActivationRequestLifecycleDialog
          action={
            actions.activeAction === "delete"
              ? "delete"
              : actions.activeAction === "restore"
                ? "restore"
                : "cancel"
          }
          isPending={actions.isLifecyclePending}
          onConfirm={(reason) => {
            void actions.confirmLifecycleAction(reason);
          }}
          onOpenChange={(open) => {
            if (!open) actions.closeAction();
          }}
          open={
            actions.activeAction === "cancel" ||
            actions.activeAction === "delete" ||
            actions.activeAction === "restore"
          }
          request={actions.selectedRequest}
        />
      </FormPageShell>
    </PermissionGuard>
  );
}
