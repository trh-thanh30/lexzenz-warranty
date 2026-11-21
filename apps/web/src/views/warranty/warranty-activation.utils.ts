import type {
  CreatePublicWarrantyActivationRequestBody,
  VietnamProvince,
  VietnamWard,
} from "@repo/shared";
import {
  isActivationCodeFormatValid,
  normalizeActivationCode,
} from "@repo/shared/utils";
import type { WarrantyActivationFormValues } from "./warranty-activation-form.schema";

export function getCurrentWarrantyActivationDateTimeValue(
  now: Date = new Date(),
) {
  const pad = (part: number) => String(part).padStart(2, "0");

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function getActivationCodeFromQrFragment(fragment: string) {
  const params = new URLSearchParams(fragment.replace(/^#\??/, ""));
  const rawCode = params.get("code");
  if (!rawCode) return null;

  const activationCode = normalizeActivationCode(rawCode);
  return isActivationCodeFormatValid(activationCode) ? activationCode : null;
}

export function toWarrantyActivationRequestBody({
  provinces,
  values,
  wards,
}: {
  provinces: VietnamProvince[];
  values: WarrantyActivationFormValues;
  wards: VietnamWard[];
}): CreatePublicWarrantyActivationRequestBody {
  const province = provinces.find(
    (item) => String(item.code) === values.provinceCode,
  );
  const ward = wards.find((item) => String(item.code) === values.wardCode);

  if (!province || !ward) {
    throw new Error("Selected activation address is invalid");
  }

  const customerEmail = values.customerEmail.trim().toLowerCase();

  return {
    activationCode: values.activationCode.trim().toUpperCase(),
    addressDetail: values.addressDetail.trim(),
    customerEmail,
    customerName: values.customerName.trim(),
    customerPhone: values.customerPhone.trim(),
    installedAt: new Date(values.installedAt).toISOString(),
    provinceCode: values.provinceCode,
    provinceName: province.name,
    vehiclePlate: values.vehiclePlate.trim().toUpperCase(),
    wardCode: values.wardCode,
    wardName: ward.name,
  };
}
