import type {
  ACTIVATION_CODE_BATCH_DELETION_STATUSES,
  ACTIVATION_CODE_BATCH_REVOKE_SCOPES,
} from "../constants/activation-code-batches.ts";

export type ActivationCodeBatchRevokeScope =
  (typeof ACTIVATION_CODE_BATCH_REVOKE_SCOPES)[number];

export type ActivationCodeBatchDeletionStatus =
  (typeof ACTIVATION_CODE_BATCH_DELETION_STATUSES)[number];

export type ActivationCodeBatchCreationPolicy = {
  defaultBatchQuantity: number;
  minBatchQuantity: number;
  maxBatchQuantity: number;
};

export type ActivationCodePrefixChangeSummary = {
  id: string;
  fromPrefix: string;
  toPrefix: string;
  changedAt: string;
  changedBy: { id: string; name: string };
};

export type RevokeActivationCodeBatchRequest = {
  scope?: ActivationCodeBatchRevokeScope;
};

export type ActivationCodeBatchRevokePreview = {
  batchId: string;
  totalCount: number;
  unassignedRevocableCount: number;
  assignedRevocableCount: number;
  requestProtectedCount: number;
  activatedProtectedCount: number;
};

export type ActivationCodeBatchRevokeResult = {
  batchId: string;
  scope: ActivationCodeBatchRevokeScope;
  revokedCount: number;
};

export type ActivationCodeBatchDeletePreview = {
  batchId: string;
  availableCount: number;
  revocableCount: number;
  protectedAvailableCount: number;
  pendingApprovalCount: number;
  runningPrintJobCount: number;
  activatedCount: number;
  canDelete: boolean;
};

export type ActivationCodeBatchSoftDeleteResult = {
  batchId: string;
  deletedAt: string;
  deletedById: string;
  revokedCount: number;
};

export type ActivationCodeBatchRestoreResult = {
  batchId: string;
  restored: boolean;
};
