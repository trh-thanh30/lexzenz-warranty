"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type {
  ReviewWarrantyActivationRequestBody,
  WarrantyActivationRequestSummary,
} from "@repo/shared";
import { useExcel } from "@/src/hooks/use-excel";
import { useToast } from "@/src/hooks/use-toast";
import { getLocalizedApiError } from "@/src/lib/localized-api-error.utils";
import {
  useCancelWarrantyActivationRequest,
  useDeleteWarrantyActivationRequest,
  useRestoreWarrantyActivationRequest,
  useReviewWarrantyActivationRequest,
} from "@/src/hooks/use-warranty-activation-requests";
import { warrantyActivationRequestsService } from "@/src/services/warranty-activation-requests/warranty-activation-requests.service";
import type {
  SelectedWarrantyActivationRequest,
  WarrantyActivationRequestAction,
} from "../warranty-activation-requests.types";

type CertificateAction = "view" | "download";

export function useWarrantyActivationRequestActions() {
  const t = useTranslations("WarrantyActivationRequestsAdmin");
  const tApiErrors = useTranslations("ApiErrors");
  const locale = useLocale();
  const toast = useToast();
  const { downloadBlob } = useExcel();
  const [activeAction, setActiveAction] =
    useState<WarrantyActivationRequestAction | null>(null);
  const [certificateActionRequestId, setCertificateActionRequestId] = useState<
    string | null
  >(null);
  const [certificateAction, setCertificateAction] =
    useState<CertificateAction | null>(null);
  const [selectedRequest, setSelectedRequest] =
    useState<SelectedWarrantyActivationRequest>(null);
  const reviewMutation = useReviewWarrantyActivationRequest(
    selectedRequest?.id ?? null,
  );
  const cancelMutation = useCancelWarrantyActivationRequest(
    selectedRequest?.id ?? null,
  );
  const deleteMutation = useDeleteWarrantyActivationRequest(
    selectedRequest?.id ?? null,
  );
  const restoreMutation = useRestoreWarrantyActivationRequest(
    selectedRequest?.id ?? null,
  );

  function openAction(
    request: NonNullable<SelectedWarrantyActivationRequest>,
    action: WarrantyActivationRequestAction,
  ) {
    setSelectedRequest(request);
    setActiveAction(action);
  }

  function closeAction() {
    setActiveAction(null);
    setSelectedRequest(null);
  }

  async function review(body: ReviewWarrantyActivationRequestBody) {
    if (!selectedRequest) return;

    try {
      const request = await reviewMutation.mutateAsync({
        ...body,
        locale: locale === "en" ? "en" : "vi",
      });
      if (body.status === "APPROVED") {
        toast.success(
          request.certificate?.recipientEmail
            ? t("approved")
            : t("approvedWithoutEmail"),
        );
      } else {
        toast.success(t("rejected"));
      }
      closeAction();
    } catch (error) {
      toast.error(
        getLocalizedApiError(error, t, {
          apiErrors: tApiErrors,
          fallbackKey: "reviewError",
          preferApiMessage: true,
        }),
      );
    }
  }

  async function confirmLifecycleAction(reason?: string) {
    if (!selectedRequest || !activeAction) return;

    try {
      if (activeAction === "cancel") {
        await cancelMutation.mutateAsync({ reason: reason?.trim() ?? "" });
        toast.success(t("cancelSuccess"));
      } else if (activeAction === "delete") {
        await deleteMutation.mutateAsync({ reason: reason?.trim() ?? "" });
        toast.success(t("deleteSuccess"));
      } else if (activeAction === "restore") {
        await restoreMutation.mutateAsync();
        toast.success(t("restoreSuccess"));
      }
      closeAction();
    } catch (error) {
      toast.error(
        getLocalizedApiError(error, t, {
          apiErrors: tApiErrors,
          fallbackKey: "lifecycleActionError",
          preferApiMessage: true,
        }),
      );
    }
  }

  async function viewCertificate(request: WarrantyActivationRequestSummary) {
    if (!request.certificate) return;

    try {
      setCertificateActionRequestId(request.id);
      setCertificateAction("view");
      toast.info(t("loadingCertificate"));
      const blob =
        await warrantyActivationRequestsService.viewWarrantyActivationRequestCertificate(
          request.id,
        );
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      toast.error(
        getLocalizedApiError(error, t, {
          apiErrors: tApiErrors,
          fallbackKey: "viewCertificateError",
        }),
      );
    } finally {
      setCertificateActionRequestId(null);
      setCertificateAction(null);
    }
  }

  async function downloadCertificate(
    request: WarrantyActivationRequestSummary,
  ) {
    if (!request.certificate) return;

    try {
      setCertificateActionRequestId(request.id);
      setCertificateAction("download");
      toast.info(t("loadingCertificate"));
      const blob =
        await warrantyActivationRequestsService.downloadWarrantyActivationRequestCertificate(
          request.id,
        );
      downloadBlob(blob, `${request.certificate.certificateNumber}.pdf`);
      toast.success(t("downloadedCertificate"));
    } catch (error) {
      toast.error(
        getLocalizedApiError(error, t, {
          apiErrors: tApiErrors,
          fallbackKey: "downloadCertificateError",
        }),
      );
    } finally {
      setCertificateActionRequestId(null);
      setCertificateAction(null);
    }
  }

  return {
    activeAction,
    certificateActionRequestId,
    certificateAction,
    closeAction,
    confirmLifecycleAction,
    downloadCertificate,
    isReviewing: reviewMutation.isPending,
    isLifecyclePending:
      cancelMutation.isPending ||
      deleteMutation.isPending ||
      restoreMutation.isPending,
    openAction,
    review,
    selectedRequest,
    viewCertificate,
  };
}
