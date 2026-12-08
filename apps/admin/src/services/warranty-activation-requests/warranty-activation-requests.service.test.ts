import assert from "node:assert/strict";
import test from "node:test";
import { createWarrantyActivationRequestsService } from "./create-warranty-activation-requests.service.ts";
import type { WarrantyActivationRequestsHttpClient } from "./warranty-activation-requests.types.ts";

test("exports activation requests with reconciliation filters", async () => {
  const calls: unknown[] = [];
  const blob = new Blob(["export"]);
  const http = {
    async get(url: string, config?: unknown) {
      calls.push({ url, config });
      return { data: blob };
    },
  };

  const result = await createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  ).exportWarrantyActivationRequests({
    dateFrom: "2026-07-01",
    dateTo: "2026-07-31",
    search: "Nguyen Van A",
    status: "PENDING",
  });

  assert.equal(result, blob);
  assert.deepEqual(calls, [
    {
      url: "/warranty-activation-requests/export",
      config: {
        params: {
          dateFrom: "2026-07-01",
          dateTo: "2026-07-31",
          search: "Nguyen Van A",
          status: "PENDING",
        },
        responseType: "blob",
      },
    },
  ]);
});

test("downloads an activation request certificate as a blob", async () => {
  const calls: unknown[] = [];
  const blob = new Blob(["pdf"]);
  const http = {
    async get(url: string, config?: unknown) {
      calls.push({ url, config });
      return { data: blob };
    },
  };

  const result = await createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  ).downloadWarrantyActivationRequestCertificate("request-id");

  assert.equal(result, blob);
  assert.deepEqual(calls, [
    {
      url: "/warranty-activation-requests/request-id/certificate/download",
      config: { responseType: "blob" },
    },
  ]);
});

test("retries an aggregate activation request certificate", async () => {
  const calls: unknown[] = [];
  const http = {
    async post(url: string, body?: unknown) {
      calls.push({ method: "POST", url, body });
      return { data: { success: true, data: { id: "request-id" } } };
    },
  };
  const service = createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  );

  await service.retryWarrantyActivationRequestCertificate("request-id");

  assert.deepEqual(calls, [
    {
      method: "POST",
      url: "/warranty-activation-requests/request-id/certificate/retry",
      body: {},
    },
  ]);
});

test("sends lifecycle actions to their dedicated endpoints", async () => {
  const calls: unknown[] = [];
  const http = {
    async post(url: string, body?: unknown) {
      calls.push({ method: "POST", url, body });
      return { data: { success: true, data: { id: "request-id" } } };
    },
  };
  const service = createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  );

  await service.cancelWarrantyActivationRequest("request-id", {
    reason: "Khách yêu cầu hủy",
  });
  await service.deleteWarrantyActivationRequest("request-id", {
    reason: "Dữ liệu thử nghiệm",
  });
  await service.restoreWarrantyActivationRequest("request-id");

  assert.deepEqual(calls, [
    {
      method: "POST",
      url: "/warranty-activation-requests/request-id/cancel",
      body: { reason: "Khách yêu cầu hủy" },
    },
    {
      method: "POST",
      url: "/warranty-activation-requests/request-id/delete",
      body: { reason: "Dữ liệu thử nghiệm" },
    },
    {
      method: "POST",
      url: "/warranty-activation-requests/request-id/restore",
      body: {},
    },
  ]);
});

test("passes deleted-record visibility to the list API", async () => {
  const calls: unknown[] = [];
  const http = {
    async get(url: string, config?: unknown) {
      calls.push({ url, config });
      return {
        data: {
          success: true,
          data: { items: [], meta: { page: 1, total: 0, totalPages: 0 } },
        },
      };
    },
  };
  const service = createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  );

  await service.listWarrantyActivationRequests({ visibility: "DELETED" });

  assert.deepEqual(calls, [
    {
      url: "/warranty-activation-requests",
      config: { params: { visibility: "DELETED" } },
    },
  ]);
});
test("creates an admin activation request from a selected product", async () => {
  const calls: unknown[] = [];
  const body = {
    productId: "23684bbd-b6e0-401a-9ba4-97e1b98176fd",
    addressDetail: "1 Nguyen Trai",
    customerEmail: "customer@example.com",
    customerId: "68a1578a-b13e-45de-b008-e357392be715",
    customerName: "Nguyen Van A",
    customerPhone: "0901234567",
    installedAt: "2026-09-09T14:30:00.000Z",
    provinceCode: "79",
    provinceName: "TP Ho Chi Minh",
    wardCode: "26734",
    wardName: "Phuong Ben Thanh",
  };
  const http = {
    async post(url: string, requestBody?: unknown) {
      calls.push({ url, body: requestBody });
      return { data: { success: true, data: { id: "request-id" } } };
    },
  };

  await createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  ).createAdminWarrantyActivationRequest(body);

  assert.deepEqual(calls, [
    { url: "/warranty-activation-requests/admin", body },
  ]);
});

test("updates an admin activation request through its canonical detail route", async () => {
  const calls: unknown[] = [];
  const body = {
    productId: "23684bbd-b6e0-401a-9ba4-97e1b98176fd",
    addressDetail: "1 Nguyen Trai",
    customerId: "68a1578a-b13e-45de-b008-e357392be715",
    customerName: "Nguyen Van A",
    customerPhone: "0901234567",
    installedAt: "2026-09-09T14:30:00.000Z",
    provinceCode: "79",
    provinceName: "TP Ho Chi Minh",
    wardCode: "26734",
    wardName: "Phuong Ben Thanh",
  };
  const http = {
    async patch(url: string, requestBody?: unknown) {
      calls.push({ url, body: requestBody });
      return { data: { success: true, data: { id: "request-id" } } };
    },
  };

  await createWarrantyActivationRequestsService(
    http as unknown as WarrantyActivationRequestsHttpClient,
  ).updateAdminWarrantyActivationRequest("request-id", body);

  assert.deepEqual(calls, [
    { url: "/warranty-activation-requests/request-id", body },
  ]);
});
