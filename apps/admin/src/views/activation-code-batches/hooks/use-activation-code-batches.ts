"use client";

import { useDebounce } from "@repo/hooks";
import type {
  ActivationCodeBatchDeletionStatus,
  ActivationCodeBatchRevokeScope,
  ActivationCodeReportStatus,
} from "@repo/shared";
import { useAuth } from "@/src/app/providers/auth-provider";
import { useExcel } from "@/src/hooks/use-excel";
import { usePermissions } from "@/src/hooks/use-permissions";
import { useToast } from "@/src/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_ACTIVATION_CODE_PREFIX,
  PERMISSIONS,
} from "@repo/shared/constants";
import { activationCodesService } from "@/src/services/activation-codes/activation-codes.service";
import { useState } from "react";
import { useTranslations } from "next-intl";

const ACTIVATION_CODE_BATCHES_PAGE_SIZE = 10;

export function useActivationCodeBatches() {
  const t = useTranslations("ActivationCodeBatches");
  const toast = useToast();
  const { createDatedFilename, downloadBlob } = useExcel();
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  const canView = hasPermission(PERMISSIONS.ACTIVATION_CODE_BATCH_VIEW);
  const canCreate = hasPermission(PERMISSIONS.ACTIVATION_CODE_BATCH_CREATE);
  const canRevoke = hasPermission(PERMISSIONS.ACTIVATION_CODE_BATCH_REVOKE);
  const canDelete = hasPermission(PERMISSIONS.ACTIVATION_CODE_BATCH_DELETE);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(ACTIVATION_CODE_BATCHES_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ActivationCodeReportStatus | "">("");
  const [deletionStatus, setDeletionStatus] =
    useState<ActivationCodeBatchDeletionStatus>("ACTIVE");
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [prefix, setPrefix] = useState(DEFAULT_ACTIVATION_CODE_PREFIX);
  const [quantity, setQuantity] = useState("");
  const queryClient = useQueryClient();
  const debouncedSearch = useDebounce(search.trim(), 300);
  const query = useQuery({
    enabled: Boolean(user) && canView,
    queryFn: () =>
      activationCodesService.listBatches({
        limit: pageSize,
        page,
        search: debouncedSearch || undefined,
        status: status || undefined,
        deletionStatus,
      }),
    queryKey: [
      "activation-code-batches",
      { debouncedSearch, deletionStatus, page, pageSize, status },
    ],
  });
  const creationPolicyQuery = useQuery({
    enabled: Boolean(user) && canCreate && isCreateOpen,
    queryFn: () => activationCodesService.getBatchCreationPolicy(),
    queryKey: ["activation-code-batches", "creation-policy"],
  });
  const createMutation = useMutation({
    mutationFn: () =>
      activationCodesService.createBatch({
        batchName: batchName.trim() || undefined,
        prefix,
        quantity: quantity.trim() ? Number(quantity) : undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["activation-code-batches"],
      });
      setCreateOpen(false);
      setBatchName("");
      setPrefix(DEFAULT_ACTIVATION_CODE_PREFIX);
      setQuantity("");
    },
  });
  const revokeMutation = useMutation({
    mutationFn: ({
      batchId,
      scope,
    }: {
      batchId: string;
      scope: ActivationCodeBatchRevokeScope;
    }) => activationCodesService.revokeBatch(batchId, { scope }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["activation-code-batches"],
      });
    },
  });
  const exportMutation = useMutation({
    mutationFn: () => activationCodesService.exportReport(),
    onSuccess: (blob) => {
      downloadBlob(blob, createDatedFilename("activation-code-report"));
      toast.success(t("excel.exported"));
    },
    onError: () => toast.error(t("excel.exportError")),
  });
  const deleteMutation = useMutation({
    mutationFn: (batchId: string) =>
      activationCodesService.deleteBatch(batchId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["activation-code-batches"],
      });
    },
  });
  const restoreMutation = useMutation({
    mutationFn: (batchId: string) =>
      activationCodesService.restoreBatch(batchId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["activation-code-batches"],
      });
    },
  });

  return {
    canView,
    canCreate,
    canRevoke,
    canDelete,
    batchName,
    createMutation,
    deleteMutation,
    deletionStatus,
    creationPolicyQuery,
    exportMutation,
    isCreateOpen,
    page,
    pageSize,
    prefix,
    query,
    search,
    quantity,
    revokeMutation,
    restoreMutation,
    setCreateOpen,
    setBatchName,
    setPage,
    setPageSize: (value: number) => {
      setPage(1);
      setPageSize(value);
    },
    setPrefix,
    setSearch: (value: string) => {
      setPage(1);
      setSearch(value);
    },
    setQuantity,
    setStatus: (value: ActivationCodeReportStatus | "") => {
      setPage(1);
      setStatus(value);
    },
    setDeletionStatus: (value: ActivationCodeBatchDeletionStatus) => {
      setPage(1);
      setDeletionStatus(value);
    },
    status,
  };
}
