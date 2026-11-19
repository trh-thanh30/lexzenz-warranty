import type { HttpDelete, HttpGet, HttpWrite } from "../service.types";
import type {
  ActivationCodeBatchCreationPolicy,
  ActivationCodeBatchRevokePreview,
  ActivationCodeReport,
  RevokeActivationCodeBatchRequest,
} from "@repo/shared";
import type {
  ActivationCodeBatchList,
  ActivationCodeBatchListQuery,
  CreateActivationCodeBatchBody,
  CreateActivationCodeBatchResult,
  UpdateActivationCodeBatchBody,
  RevokeActivationCodeBatchResult,
} from "./activation-code-batches.types";

export type ActivationCodesHttpClient = {
  get: HttpGet;
  post: HttpWrite;
  patch: HttpWrite;
  delete: HttpDelete;
};

export type ActivationCodeReportFilters = {
  dateFrom?: string;
  dateTo?: string;
  batchId?: string;
  provinceCode?: string;
};

export type ActivationCodeReportService = {
  exportReport: (filters?: ActivationCodeReportFilters) => Promise<Blob>;
  getReport: (
    filters?: ActivationCodeReportFilters,
  ) => Promise<ActivationCodeReport>;
};

export type ActivationCodeBatchService = {
  getBatchCreationPolicy: () => Promise<ActivationCodeBatchCreationPolicy>;
  listBatches: (
    query?: ActivationCodeBatchListQuery,
  ) => Promise<ActivationCodeBatchList>;
  createBatch: (
    body: CreateActivationCodeBatchBody,
  ) => Promise<CreateActivationCodeBatchResult>;
  updateBatch: (
    batchId: string,
    body: UpdateActivationCodeBatchBody,
  ) => Promise<{
    id: string;
    batchCode: string;
    batchName: string;
    prefix: string;
  }>;
  getBatchRevokePreview: (
    batchId: string,
  ) => Promise<ActivationCodeBatchRevokePreview>;
  revokeCode: (codeId: string) => Promise<void>;
  revokeBatch: (
    batchId: string,
    body?: RevokeActivationCodeBatchRequest,
  ) => Promise<RevokeActivationCodeBatchResult>;
};
