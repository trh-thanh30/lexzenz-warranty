export function normalizePhoneNumber(value?: string | null) {
  return value?.replace(/\D/g, "") ?? "";
}

export function normalizeVietnamPhoneNumber(value?: string | null) {
  const compactPhone = value?.replace(/[\s().-]/g, "") ?? "";

  return compactPhone.startsWith("+84")
    ? `0${compactPhone.slice(3)}`
    : compactPhone;
}
