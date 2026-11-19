import type {
  ActivationCodeBatchRevokeResult,
  ActivationCodeReportStatus,
  ActivationCodeAssignedProduct,
  ActivationCodeDetailList,
  ActivationCodePrefixChangeSummary,
  ActivationCodeBatchDeletionStatus,
  PaginatedResponse,
} from "@repo/shared";

export type ActivationCodeBatchListItem = {
  id: string;
  batchCode: string;
  batchName: string;
  prefix: string;
  productSku: string;
  productName: string;
  quantity: number;
  assignableCount: number;
  assignedCount: number;
  expiresAt: string;
  createdAt: string;
  statusCounts: Partial<Record<ActivationCodeReportStatus, number>>;
  prefixHistory: ActivationCodePrefixChangeSummary[];
  deletedAt: string | null;
  deletedBy: { id: string; name: string } | null;
};

export type ActivationCodeBatchList =
  PaginatedResponse<ActivationCodeBatchListItem>;

export type ActivationCodeBatchListQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: ActivationCodeReportStatus;
  deletionStatus?: ActivationCodeBatchDeletionStatus;
};

export type CreateActivationCodeBatchBody = {
  batchName?: string;
  prefix?: string;
  sourceProductId?: string;
  quantity?: number;
};

export type CreateActivationCodeBatchResult = {
  id: string;
  batchCode: string;
  batchName: string;
  prefix: string;
  quantity: number;
  expiresAt: string;
};

export type UpdateActivationCodeBatchResult = {
  id: string;
  batchCode: string;
  batchName: string;
  prefix: string;
  prefixChange: Omit<ActivationCodePrefixChangeSummary, "changedBy"> | null;
};

export type UpdateActivationCodeBatchBody = {
  batchName: string;
  prefix: string;
};

export type RevokeActivationCodeBatchResult = ActivationCodeBatchRevokeResult;

export type ActivationCodeDetailQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: ActivationCodeReportStatus;
};

export type AvailableActivationCode = {
  id: string;
  maskedCode: string;
  copyCode?: string;
  batchCode: string;
  batchName: string;
  productName: string;
  productSku: string;
  expiresAt: string;
  status: ActivationCodeReportStatus;
  selectable: boolean;
  assignedProduct: ActivationCodeAssignedProduct | null;
};

export type AvailableActivationCodeList =
  PaginatedResponse<AvailableActivationCode>;

export type { ActivationCodeDetailList };
