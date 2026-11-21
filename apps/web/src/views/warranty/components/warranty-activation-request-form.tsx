"use client";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/src/components/common/form";
import { formControlFocusClassName } from "@/src/components/common/form-control.constants";
import {
  isTurnstileEnabled,
  TurnstileWidget,
} from "@/src/components/common/turnstile-widget";
import { useVietnamProvinces } from "@/src/hooks/use-vietnam-provinces";
import { useVietnamWards } from "@/src/hooks/use-vietnam-wards";
import {
  getWarrantyActivationErrorKind,
  isActivationCodeErrorKind,
  type WarrantyActivationErrorKind,
} from "@/src/hooks/use-warranty-activation-request";
import { zodResolver } from "@hookform/resolvers/zod";
import type {
  CreatePublicWarrantyActivationRequestBody,
  PublicWarrantyActivationRequestReceipt,
} from "@repo/shared";
import { Button } from "@repo/ui/button";
import { DateTimePicker } from "@repo/ui/date-time-picker";
import { Input } from "@repo/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/select";
import { Textarea } from "@repo/ui/textarea";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type WheelEvent } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createWarrantyActivationFormSchema,
  type WarrantyActivationFormValues,
} from "../warranty-activation-form.schema";
import {
  getActivationCodeFromQrFragment,
  getCurrentWarrantyActivationDateTimeValue,
  toWarrantyActivationRequestBody,
} from "../warranty-activation.utils";

type WarrantyActivationRequestFormProps = {
  errorKind: WarrantyActivationErrorKind | null;
  isPending: boolean;
  onResetError: () => void;
  onSubmit: (
    body: CreatePublicWarrantyActivationRequestBody,
    turnstileToken?: string,
  ) => Promise<PublicWarrantyActivationRequestReceipt>;
};

const defaultValues: WarrantyActivationFormValues = {
  addressDetail: "",
  customerEmail: "",
  customerName: "",
  customerPhone: "",
  installedAt: "",
  provinceCode: "",
  vehiclePlate: "",
  wardCode: "",
  activationCode: "",
};

export function WarrantyActivationRequestForm({
  errorKind,
  isPending,
  onResetError,
  onSubmit,
}: WarrantyActivationRequestFormProps) {
  const t = useTranslations("Warranty.activate");
  const schema = useMemo(
    () =>
      createWarrantyActivationFormSchema({
        addressRequired: t("validation.addressRequired"),
        customerEmailInvalid: t("validation.customerEmailInvalid"),
        customerEmailRequired: t("validation.customerEmailRequired"),
        customerNameInvalid: t("validation.customerNameInvalid"),
        customerPhoneInvalid: t("validation.customerPhoneInvalid"),
        installedAtFuture: t("validation.installedAtFuture"),
        installedAtInvalid: t("validation.installedAtInvalid"),
        installedAtRequired: t("validation.installedAtRequired"),
        provinceRequired: t("validation.provinceRequired"),
        vehiclePlateInvalid: t("validation.vehiclePlateInvalid"),
        wardRequired: t("validation.wardRequired"),
        activationCodeInvalid: t("validation.activationCodeInvalid"),
      }),
    [t],
  );
  const form = useForm<WarrantyActivationFormValues>({
    defaultValues,
    resolver: zodResolver(schema),
  });
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [wasActivationCodePrefilled, setWasActivationCodePrefilled] =
    useState(false);
  const provinceCode = form.watch("provinceCode");
  const provinceCodeNumber = provinceCode ? Number(provinceCode) : null;
  const provincesQuery = useVietnamProvinces();
  const wardsQuery = useVietnamWards(provinceCodeNumber);

  useEffect(() => {
    if (form.getValues("installedAt")) return;

    form.setValue("installedAt", getCurrentWarrantyActivationDateTimeValue(), {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: false,
    });
  }, [form]);

  useEffect(() => {
    const prefillActivationCode = () => {
      const activationCode = getActivationCodeFromQrFragment(
        window.location.hash,
      );
      if (!activationCode) return;

      form.setValue("activationCode", activationCode, {
        shouldDirty: false,
        shouldTouch: false,
        shouldValidate: true,
      });
      form.setValue(
        "installedAt",
        getCurrentWarrantyActivationDateTimeValue(),
        {
          shouldDirty: false,
          shouldTouch: false,
          shouldValidate: false,
        },
      );
      setWasActivationCodePrefilled(true);

      const currentUrl = new URL(window.location.href);
      window.history.replaceState(
        window.history.state,
        "",
        `${currentUrl.pathname}${currentUrl.search}`,
      );
    };

    prefillActivationCode();
    window.addEventListener("hashchange", prefillActivationCode);
    return () =>
      window.removeEventListener("hashchange", prefillActivationCode);
  }, [form]);

  useEffect(() => {
    const subscription = form.watch((_values, { name }) => {
      if (!errorKind) return;

      if (isActivationCodeErrorKind(errorKind)) {
        if (name !== "activationCode") return;
        form.clearErrors("activationCode");
      }

      onResetError();
    });

    return () => subscription.unsubscribe();
  }, [errorKind, form, onResetError]);

  useEffect(() => {
    if (!isActivationCodeErrorKind(errorKind)) return;

    form.setError(
      "activationCode",
      {
        message: t(`errors.${errorKind}`),
        type: "server",
      },
      { shouldFocus: true },
    );
  }, [errorKind, form, t]);

  const handleSubmit = async (values: WarrantyActivationFormValues) => {
    const province = provincesQuery.data.find(
      (item) => String(item.code) === values.provinceCode,
    );
    const ward = wardsQuery.data.find(
      (item) => String(item.code) === values.wardCode,
    );

    if (!province) {
      form.setError("provinceCode", {
        message: t("validation.provinceRequired"),
      });
      return;
    }

    if (!ward) {
      form.setError("wardCode", {
        message: t("validation.wardRequired"),
      });
      return;
    }

    try {
      const installedAt = wasActivationCodePrefilled
        ? values.installedAt
        : getCurrentWarrantyActivationDateTimeValue();
      if (!wasActivationCodePrefilled) {
        form.setValue("installedAt", installedAt, {
          shouldDirty: false,
          shouldTouch: false,
          shouldValidate: false,
        });
      }
      const submittedValues = { ...values, installedAt };

      await onSubmit(
        toWarrantyActivationRequestBody({
          provinces: provincesQuery.data,
          values: submittedValues,
          wards: wardsQuery.data,
        }),
        turnstileToken ?? undefined,
      );
      toast.success(t("success.title"));
      form.reset({
        ...defaultValues,
        installedAt: getCurrentWarrantyActivationDateTimeValue(),
      });
      setWasActivationCodePrefilled(false);
      setTurnstileToken(null);
    } catch (error) {
      setTurnstileResetKey((value) => value + 1);
      const submittedErrorKind = getWarrantyActivationErrorKind(error);

      if (isActivationCodeErrorKind(submittedErrorKind)) {
        form.setError(
          "activationCode",
          {
            message: t(`errors.${submittedErrorKind}`),
            type: "server",
          },
          { shouldFocus: true },
        );
      }
    }
  };

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(handleSubmit)}>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="customerName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.customerName.label")}
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="name"
                    className={`h-12 rounded-md border-border-gray bg-white text-sm md:text-base ${formControlFocusClassName}`}
                    maxLength={120}
                    placeholder={t("fields.customerName.placeholder")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="installedAt"
            render={({ field }) => (
              <FormItem className="min-w-0">
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.installedAt.label")}
                </FormLabel>
                <div className="[&_input]:h-12 [&_button]:size-12">
                  <DateTimePicker
                    ariaLabel={t("fields.installedAt.label")}
                    calendarAriaLabel={t(
                      "fields.installedAt.calendarAriaLabel",
                    )}
                    clearLabel={t("fields.installedAt.clearLabel")}
                    disabled
                    hourLabel={t("fields.installedAt.hourLabel")}
                    id="warranty-activation-installed-at"
                    minuteLabel={t("fields.installedAt.minuteLabel")}
                    onValueChange={field.onChange}
                    placeholder={t("fields.installedAt.placeholder")}
                    inputClassName="text-sm font-semibold text-deep-black disabled:opacity-100 md:text-base dark:text-white"
                    resetLabel={t("fields.installedAt.resetLabel")}
                    value={field.value}
                  />
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="customerPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.phone.label")}
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="tel"
                    className={`h-12 rounded-md border-border-gray bg-white text-sm md:text-base ${formControlFocusClassName}`}
                    inputMode="tel"
                    maxLength={32}
                    placeholder={t("fields.phone.placeholder")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="customerEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.customerEmail.label")}
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="email"
                    className={`h-12 rounded-md border-border-gray bg-white text-sm md:text-base ${formControlFocusClassName}`}
                    maxLength={160}
                    placeholder={t("fields.customerEmail.placeholder")}
                    type="email"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="vehiclePlate"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.carPlate.label")}
                </FormLabel>
                <FormControl>
                  <Input
                    className={`h-12 rounded-md border-border-gray bg-white text-sm uppercase md:text-base ${formControlFocusClassName}`}
                    maxLength={32}
                    placeholder={t("fields.carPlate.placeholder")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="activationCode"
            render={({ field }) => (
              <FormItem className="min-w-0 space-y-0">
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.activationCode.label")}
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    className={`h-12 rounded-md border-border-gray bg-white font-mono text-sm uppercase md:text-base ${formControlFocusClassName}`}
                    maxLength={120}
                    placeholder={t("fields.activationCode.placeholder")}
                    {...field}
                    onChange={(event) => {
                      setWasActivationCodePrefilled(false);
                      field.onChange(event);
                    }}
                  />
                </FormControl>
                <FormDescription
                  aria-live="polite"
                  className={`text-xs leading-5 font-medium ${
                    wasActivationCodePrefilled ? "text-success-text" : ""
                  }`}
                >
                  {t(
                    wasActivationCodePrefilled
                      ? "fields.activationCode.qrPrefilled"
                      : "fields.activationCode.description",
                  )}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="provinceCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.province.label")}
                </FormLabel>
                <Select
                  disabled={provincesQuery.isLoading || provincesQuery.isError}
                  onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue("wardCode", "");
                  }}
                  value={field.value}
                >
                  <FormControl>
                    <SelectTrigger
                      className={`h-12 rounded-md border-border-gray bg-white text-sm md:text-base ${formControlFocusClassName}`}
                    >
                      <SelectValue
                        placeholder={
                          provincesQuery.isLoading
                            ? t("fields.province.loading")
                            : t("fields.province.placeholder")
                        }
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent
                    onWheelCapture={handleLocationSelectWheel}
                    viewportClassName="h-auto max-h-72 overflow-y-auto"
                  >
                    {provincesQuery.data.map((province) => (
                      <SelectItem
                        key={province.code}
                        value={String(province.code)}
                      >
                        {province.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {provincesQuery.isError ? (
                  <LocationLoadError
                    label={t("fields.province.loadError")}
                    retryLabel={t("fields.retry")}
                    onRetry={() => void provincesQuery.refetch()}
                  />
                ) : (
                  <FormMessage />
                )}
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="wardCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.ward.label")}
                </FormLabel>
                <Select
                  disabled={
                    !provinceCode || wardsQuery.isLoading || wardsQuery.isError
                  }
                  onValueChange={field.onChange}
                  value={field.value}
                >
                  <FormControl>
                    <SelectTrigger
                      className={`h-12 rounded-md border-border-gray bg-white text-sm md:text-base ${formControlFocusClassName}`}
                    >
                      <SelectValue
                        placeholder={
                          wardsQuery.isLoading
                            ? t("fields.ward.loading")
                            : t("fields.ward.placeholder")
                        }
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent
                    onWheelCapture={handleLocationSelectWheel}
                    viewportClassName="h-auto max-h-72 overflow-y-auto"
                  >
                    {wardsQuery.data.map((ward) => (
                      <SelectItem key={ward.code} value={String(ward.code)}>
                        {ward.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {wardsQuery.isError ? (
                  <LocationLoadError
                    label={t("fields.ward.loadError")}
                    retryLabel={t("fields.retry")}
                    onRetry={() => void wardsQuery.refetch()}
                  />
                ) : (
                  <FormMessage />
                )}
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="addressDetail"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel className="text-sm font-semibold uppercase text-deep-black">
                  {t("fields.addressDetail.label")}
                </FormLabel>
                <FormControl>
                  <Textarea
                    autoComplete="street-address"
                    className={`min-h-24 resize-y rounded-md border-border-gray bg-white text-sm md:text-base ${formControlFocusClassName}`}
                    maxLength={255}
                    placeholder={t("fields.addressDetail.placeholder")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <TurnstileWidget
          onTokenChange={setTurnstileToken}
          resetKey={turnstileResetKey}
        />

        <Button
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-premium-red text-sm font-semibold uppercase text-white shadow-md transition-colors hover:bg-warm-red"
          disabled={
            isPending || (isTurnstileEnabled && turnstileToken === null)
          }
          type="submit"
        >
          <span>{isPending ? t("submitting") : t("submit")}</span>
          <Send className="size-4" />
        </Button>

        {errorKind && !isActivationCodeErrorKind(errorKind) ? (
          <p role="alert" className="text-sm font-medium text-premium-red">
            {t(`errors.${errorKind}`)}
          </p>
        ) : null}
      </form>
    </Form>
  );
}

function LocationLoadError({
  label,
  onRetry,
  retryLabel,
}: {
  label: string;
  onRetry: () => void;
  retryLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-premium-red">
      <span>{label}</span>
      <button
        className="font-semibold underline underline-offset-4"
        onClick={onRetry}
        type="button"
      >
        {retryLabel}
      </button>
    </div>
  );
}

function handleLocationSelectWheel(event: WheelEvent<HTMLDivElement>) {
  const viewport = event.currentTarget.querySelector<HTMLElement>(
    "[data-radix-select-viewport]",
  );

  if (!viewport) return;

  viewport.scrollTop += event.deltaY;
  event.stopPropagation();
}
