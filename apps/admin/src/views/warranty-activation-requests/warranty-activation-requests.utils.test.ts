import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  HttpClientError,
  type CategoryResponse,
  type ProductResponse,
} from "@repo/shared";
import type {
  VietnamProvince,
  VietnamWard,
} from "@/src/services/locations/locations.types";
import {
  buildActivationRequestItems,
  buildWarrantyActivationRequestListQuery,
  filterActivationRequestCategories,
  formatActivationRequestCreateFieldError,
  formatDealerSearchOption,
  resolveActivationRequestCreateError,
  resolveScopedProductSearch,
  toAdminActivationRequestBody,
} from "./warranty-activation-requests.utils.ts";
import {
  warrantyActivationRequestCreateFormSchema,
  type WarrantyActivationRequestCreateFormValues,
} from "./warranty-activation-requests.types.ts";
import {
  getActivationRequestProductCount,
  getActivationRequestProductTitle,
  getActivationRequestWarrantyCodeLabel,
} from "./warranty-activation-request-items.utils.ts";

const provinces = [{ code: 79, name: "TP HCM" }] as VietnamProvince[];
const wards = [{ code: 1, name: "Phuong Sai Gon" }] as VietnamWard[];
const baseValues: WarrantyActivationRequestCreateFormValues = {
  addressDetail: "",
  activationProductIds: {},
  categoryId: "",
  categoryInputValues: {},
  customerBirthdate: "",
  customerEmail: "",
  customerId: "",
  customerName: "",
  customerPhone: "",
  updateCustomerProfile: false,
  dealerAddress: "",
  dealerDistrict: "",
  dealerId: "",
  dealerName: "",
  dealerPhone: "",
  dealerProvince: "",
  filmFrontLeftSide: "",
  filmFrontRightSide: "",
  filmRearGlass: "",
  filmRearLeftSide: "",
  filmRearRightSide: "",
  filmSunroof: "",
  filmWindshield: "",
  installedAt: "2026-09-09T14:30",
  note: "",
  productId: "",
  productName: "",
  provinceCode: "",
  salesName: "",
  vehicleModel: "",
  vehiclePlate: "",
  wardCode: "",
  warrantyCode: "",
};

const validFormValues: WarrantyActivationRequestCreateFormValues = {
  ...baseValues,
  addressDetail: "Khu phố Hoàng Xá, Thị xã Thuận Thành",
  categoryId: "category-id",
  customerId: "68a1578a-b13e-45de-b008-e357392be715",
  customerName: "Nguyễn Văn A",
  customerPhone: "0901234567",
  provinceCode: "27",
  wardCode: "09442",
};

test("activation request directory uses one search query for request and warranty identifiers", () => {
  assert.deepEqual(
    buildWarrantyActivationRequestListQuery({
      dateFrom: "2026-08-01",
      dateTo: "2026-08-27",
      limit: 20,
      page: 1,
      search: "  WM-2026-ABC123  ",
      sortBy: "createdAt",
      sortOrder: "desc",
      status: "ALL",
    }),
    {
      dateFrom: "2026-08-01",
      dateTo: "2026-08-27",
      limit: 20,
      page: 1,
      search: "WM-2026-ABC123",
      sortBy: "createdAt",
      sortOrder: "desc",
      visibility: "ACTIVE",
    },
  );
});

test("admin activation accepts an address made only from ward and province", () => {
  const result = warrantyActivationRequestCreateFormSchema.safeParse({
    ...validFormValues,
    addressDetail: "",
  });

  assert.equal(result.success, true);
});

test("admin activation accepts a selected customer without address information", () => {
  const result = warrantyActivationRequestCreateFormSchema.safeParse({
    ...validFormValues,
    addressDetail: "",
    provinceCode: "",
    wardCode: "",
  });

  assert.equal(result.success, true);
});

test("activation request address detail rejects structured location units", () => {
  const result = warrantyActivationRequestCreateFormSchema.safeParse({
    ...validFormValues,
    addressDetail: "Khu phố Hoàng Xá, Phường A, Tỉnh B",
  });

  assert.equal(result.success, false);
  if (result.success) return;
  assert.equal(
    result.error.issues[0]?.message,
    "addressAdministrativeUnitNotAllowed",
  );
});

test("activation request address detail allows district and provincial roads", () => {
  for (const addressDetail of [
    "Khu phố Hoàng Xá, Thị xã Thuận Thành",
    "Số 10 Tỉnh lộ 282",
  ]) {
    const result = warrantyActivationRequestCreateFormSchema.safeParse({
      ...validFormValues,
      addressDetail,
    });

    assert.equal(result.success, true);
  }
});

test("admin activation request rejects invalid, unsupported, and future customer birthdates", () => {
  for (const customerBirthdate of ["not-a-date", "1899-12-31", "2999-01-01"]) {
    const result = warrantyActivationRequestCreateFormSchema.safeParse({
      ...validFormValues,
      customerBirthdate,
    });

    assert.equal(result.success, false);
    if (result.success) continue;
    assert.equal(
      result.error.issues.some(
        (issue) =>
          issue.path[0] === "customerBirthdate" &&
          issue.message === "birthdateInvalid",
      ),
      true,
    );
  }
});

test("admin activation request rejects a future installation date", () => {
  const futureInstallationDate = new Date(Date.now() + 60_000).toISOString();
  const result = warrantyActivationRequestCreateFormSchema.safeParse({
    ...validFormValues,
    installedAt: futureInstallationDate,
  });

  assert.equal(result.success, false);
  if (result.success) return;
  assert.equal(
    result.error.issues.some(
      (issue) =>
        issue.path[0] === "installedAt" &&
        issue.message === "installedAtFuture",
    ),
    true,
  );
});

test("admin activation request requires an installation date", () => {
  const result = warrantyActivationRequestCreateFormSchema.safeParse({
    ...validFormValues,
    installedAt: "",
  });

  assert.equal(result.success, false);
  if (result.success) return;
  assert.equal(
    result.error.issues.some(
      (issue) =>
        issue.path[0] === "installedAt" &&
        issue.message === "installedAtRequired",
    ),
    true,
  );
});

test("admin activation request body combines form and selected product data", () => {
  const product = {
    brand: "Black Label",
    displayName: "Film cach nhiet B C",
    id: "product-1",
    modelYear: 2026,
    model: "Premium",
    name: "Film cach nhiet",
    serialNumber: "SN-001",
  } as unknown as ProductResponse;

  assert.deepEqual(
    toAdminActivationRequestBody({
      product,
      provinces,
      values: {
        ...baseValues,
        addressDetail: " 12 Nguyen Hue ",
        categoryId: "category-1",
        categoryInputValues: {
          customNote: " Gia tri rieng ",
          windshield: " FILM-001 ",
        },
        customerBirthdate: "",
        customerEmail: " an@example.com ",
        customerId: "68a1578a-b13e-45de-b008-e357392be715",
        customerName: " Nguyen Van An ",
        customerPhone: " 0901234567 ",
        note: " ",
        productId: "product-1",
        productName: "Film cach nhiet",
        provinceCode: "79",
        wardCode: "1",
        vehicleModel: " Camry ",
        vehiclePlate: " 30A-12345 ",
        warrantyCode: "",
      },
      wards,
    }),
    {
      addressDetail: "12 Nguyen Hue",
      brand: "Black Label",
      categoryId: "category-1",
      customerEmail: "an@example.com",
      customerId: "68a1578a-b13e-45de-b008-e357392be715",
      customerName: "Nguyen Van An",
      customerPhone: "0901234567",
      filmItems: {
        windshield: "FILM-001",
      },
      manufactureYear: 2026,
      installedAt: new Date(baseValues.installedAt).toISOString(),
      metadata: {
        activationInputValues: {
          customNote: "Gia tri rieng",
          windshield: "FILM-001",
        },
      },
      model: "Premium",
      productId: "product-1",
      productName: "Film cach nhiet B C",
      provinceCode: "79",
      provinceName: "TP HCM",
      vehicleModel: "Camry",
      vehiclePlate: "30A-12345",
      wardCode: "1",
      wardName: "Phuong Sai Gon",
    },
  );
});

test("admin activation request body preserves an optional installation timestamp", () => {
  const body = toAdminActivationRequestBody({
    product: null,
    provinces,
    values: {
      ...validFormValues,
      installedAt: "2026-09-09T14:30:00+07:00",
    } as WarrantyActivationRequestCreateFormValues,
    wards,
  }) as unknown as Record<string, unknown>;

  assert.equal(body.installedAt, "2026-09-09T07:30:00.000Z");
});

test("admin activation request body opts into updating the linked Customer profile", () => {
  const body = toAdminActivationRequestBody({
    product: { id: "product-1" } as ProductResponse,
    provinces,
    values: {
      ...baseValues,
      categoryId: "category-1",
      customerId: "68a1578a-b13e-45de-b008-e357392be715",
      customerName: "Nguyen Van An",
      customerPhone: "0901234567",
      provinceCode: "79",
      updateCustomerProfile: true,
      wardCode: "1",
    },
    wards,
  });

  assert.equal(body.updateCustomerProfile, true);
});

test("admin activation request body maps physical products to configured positions", () => {
  const products = {
    rearGlass: { id: "product-2" } as ProductResponse,
    windshield: { id: "product-1" } as ProductResponse,
  };
  const activationFields = [
    {
      id: "field-1",
      key: "windshield",
      label: "Kinh lai",
      type: "PRODUCT_SELECT" as const,
    },
    {
      id: "field-2",
      key: "rearGlass",
      label: "Kinh lung",
      type: "PRODUCT_SELECT" as const,
    },
  ];

  assert.deepEqual(buildActivationRequestItems(activationFields, products), [
    {
      activationFieldId: "field-1",
      positionKey: "windshield",
      productId: "product-1",
    },
    {
      activationFieldId: "field-2",
      positionKey: "rearGlass",
      productId: "product-2",
    },
  ]);
  assert.deepEqual(
    toAdminActivationRequestBody({
      activationFields,
      activationProducts: products,
      product: null,
      provinces,
      values: {
        ...baseValues,
        addressDetail: "12 Nguyen Hue",
        activationProductIds: {
          rearGlass: "product-2",
          windshield: "product-1",
        },
        categoryId: "category-1",
        customerName: "Nguyen Van An",
        customerPhone: "0901234567",
        provinceCode: "79",
        wardCode: "1",
      },
      wards,
    }).items,
    [
      {
        activationFieldId: "field-1",
        positionKey: "windshield",
        productId: "product-1",
      },
      {
        activationFieldId: "field-2",
        positionKey: "rearGlass",
        productId: "product-2",
      },
    ],
  );
});

test("one catalogue product can be assigned to multiple activation positions", () => {
  const sharedProduct = { id: "product-1" } as ProductResponse;
  const fields = [
    {
      id: "field-1",
      key: "windshield",
      label: "Kinh lai",
      type: "PRODUCT_SELECT" as const,
    },
    {
      id: "field-2",
      key: "rearGlass",
      label: "Kinh lung",
      type: "PRODUCT_SELECT" as const,
    },
  ];

  assert.deepEqual(
    buildActivationRequestItems(fields, {
      rearGlass: sharedProduct,
      windshield: sharedProduct,
    }),
    [
      {
        activationFieldId: "field-1",
        positionKey: "windshield",
        productId: "product-1",
      },
      {
        activationFieldId: "field-2",
        positionKey: "rearGlass",
        productId: "product-1",
      },
    ],
  );

  const selectorSource = readFileSync(
    new URL(
      "./components/category-activation-input-fields.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const formHookSource = readFileSync(
    new URL(
      "./hooks/use-create-warranty-activation-request-form.ts",
      import.meta.url,
    ),
    "utf8",
  );

  assert.doesNotMatch(selectorSource, /unavailableProductIds/);
  assert.doesNotMatch(formHookSource, /isSelectedElsewhere/);
});

test("activation request list summarizes one or many physical products", () => {
  const multiRequest = {
    itemCount: 2,
    items: [{ productName: "Film SP50" }, { productName: "Film B55" }],
  } as unknown as import("@repo/shared").WarrantyActivationRequestSummary;
  const legacyRequest = {
    itemCount: 0,
    productId: "product-1",
    productName: "Camera hành trình",
  } as import("@repo/shared").WarrantyActivationRequestSummary;

  assert.equal(getActivationRequestProductCount(multiRequest), 2);
  assert.equal(getActivationRequestProductCount(legacyRequest), 1);
  assert.equal(
    getActivationRequestProductTitle(
      multiRequest,
      (count) => `${count} products`,
    ),
    "2 products",
  );
  assert.equal(
    getActivationRequestProductTitle(
      legacyRequest,
      (count) => `${count} products`,
    ),
    "Camera hành trình",
  );
});

test("activation request list shows a code count instead of the first shared code", () => {
  const multiRequest = {
    warrantyCode: "WM-FIRST",
    items: [{ warrantyCode: "WM-FIRST" }, { warrantyCode: "WM-SECOND" }],
  } as import("@repo/shared").WarrantyActivationRequestSummary;
  const singleRequest = {
    warrantyCode: "WM-ONE",
    items: [{ warrantyCode: "WM-ONE" }],
  } as import("@repo/shared").WarrantyActivationRequestSummary;

  assert.equal(
    getActivationRequestWarrantyCodeLabel(
      multiRequest,
      (count) => `${count} warranty codes`,
    ),
    "2 warranty codes",
  );
  assert.equal(
    getActivationRequestWarrantyCodeLabel(singleRequest, () => "unused"),
    "WM-ONE",
  );
});

test("activation request helpers translate known validation and API codes", () => {
  const translate = (key: string) => `translated:${key}`;
  const error = new HttpClientError({
    details: { code: "PRODUCT_WARRANTY_NOT_FOUND" },
    isNetworkError: false,
    message: "Not found",
  });

  assert.equal(
    formatActivationRequestCreateFieldError("productRequired", translate),
    "translated:productRequired",
  );
  assert.equal(
    resolveActivationRequestCreateError(error, translate),
    "translated:apiErrors.PRODUCT_WARRANTY_NOT_FOUND",
  );
});

test("activation request category filter matches name, code, and slug without accents", () => {
  const categories = [
    {
      code: "FILM",
      name: "Film cách nhiệt ô tô Lexzenz Reflex Korea Film",
      slug: "film-cach-nhiet",
    },
    {
      code: "DASHCAM",
      name: "Camera hành trình Lexzenz Dashcam",
      slug: "camera-hanh-trinh",
    },
  ].map(
    (category, index) =>
      ({
        ...category,
        createdAt: "2026-07-24T00:00:00.000Z",
        description: null,
        icon: null,
        id: `category-${index + 1}`,
        imageUrl: null,
        isActive: true,
        metadata: null,
        order: index,
        parentId: null,
        type: "PRODUCT",
        updatedAt: "2026-07-24T00:00:00.000Z",
      }) satisfies CategoryResponse,
  );

  assert.deepEqual(
    filterActivationRequestCategories(categories, "cach nhiet").map(
      (category) => category.code,
    ),
    ["FILM"],
  );
  assert.deepEqual(
    filterActivationRequestCategories(categories, "dash").map(
      (category) => category.code,
    ),
    ["DASHCAM"],
  );
});

test("product search never leaks a debounced keyword into another category", () => {
  const staleSearch = {
    categoryId: "film-category",
    value: "ceramic",
  };

  assert.equal(
    resolveScopedProductSearch("dashcam-category", staleSearch),
    undefined,
  );
  assert.equal(
    resolveScopedProductSearch("film-category", staleSearch),
    "ceramic",
  );
  assert.equal(
    resolveScopedProductSearch("film-category", {
      categoryId: "film-category",
      value: "   ",
    }),
    undefined,
  );
});

test("activation request dealer option combines useful search labels", () => {
  assert.equal(
    formatDealerSearchOption({
      address: "12 Nguyen Trai",
      createdAt: "2026-07-24T00:00:00.000Z",
      district: null,
      googleMapsUrl:
        "https://www.google.com/maps/search/?api=1&query=21.028511%2C105.804817",
      id: "dealer-1",
      isActive: true,
      latitude: 21.028511,
      longitude: 105.804817,
      metadata: null,
      name: "Đại lý Hà Nội",
      phone: "0901234567",
      province: "Thành phố Hà Nội",
      salesName: null,
      updatedAt: "2026-07-24T00:00:00.000Z",
    }),
    "Đại lý Hà Nội · Thành phố Hà Nội · 0901234567",
  );
});
