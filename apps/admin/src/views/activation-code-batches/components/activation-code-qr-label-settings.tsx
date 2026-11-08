"use client";

import type {
  ActivationLabelPrintMode,
  ActivationQrLabelRenderOptions,
} from "@repo/shared";
import { ACTIVATION_QR_LABEL_FOREGROUND_COLORS } from "@repo/shared/constants";
import {
  isActivationQrForegroundColorValid,
  normalizeActivationQrForegroundColor,
} from "@repo/shared/utils";
import { Input, RadioGroup, RadioGroupItem, Switch } from "@repo/ui";
import { Info, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";

type ActivationCodeQrLabelSettingsProps = {
  onChange: (options: ActivationQrLabelRenderOptions) => void;
  options: ActivationQrLabelRenderOptions;
  printMode: ActivationLabelPrintMode;
  qrSizeRange: { automatic: number; max: number; min: number };
};

const QR_COLOR_LABEL_KEYS: Record<
  (typeof ACTIVATION_QR_LABEL_FOREGROUND_COLORS)[number],
  "qrColorBlack" | "qrColorBlue" | "qrColorCharcoal" | "qrColorRed"
> = {
  "#000000": "qrColorBlack",
  "#1D4ED8": "qrColorBlue",
  "#1F2937": "qrColorCharcoal",
  "#B91C1C": "qrColorRed",
};

export function ActivationCodeQrLabelSettings({
  onChange,
  options,
  printMode,
  qrSizeRange,
}: ActivationCodeQrLabelSettingsProps) {
  const t = useTranslations("ActivationCodeBatches");
  const isThermal = printMode === "THERMAL_ROLL";
  const isPresetColor = ACTIVATION_QR_LABEL_FOREGROUND_COLORS.some(
    (color) => color === options.foregroundColor,
  );
  const hasValidQrColor = isActivationQrForegroundColorValid(
    options.foregroundColor,
  );
  const hasValidCustomQrSize =
    options.qrSizeMm === null ||
    (Number.isFinite(options.qrSizeMm) &&
      options.qrSizeMm >= qrSizeRange.min &&
      options.qrSizeMm <= qrSizeRange.max);

  const updateOption = <Key extends keyof ActivationQrLabelRenderOptions>(
    key: Key,
    value: ActivationQrLabelRenderOptions[Key],
  ) => onChange({ ...options, [key]: value });

  return (
    <section
      aria-labelledby="activation-qr-appearance-title"
      className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800"
    >
      <div>
        <h3
          className="text-sm font-semibold text-slate-950 dark:text-slate-50"
          id="activation-qr-appearance-title"
        >
          {t("qrAppearanceTitle")}
        </h3>
        <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
          {t("qrAppearanceDescription")}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <p
            className="text-sm font-medium text-slate-800 dark:text-slate-200"
            id="activation-qr-style-title"
          >
            {t("qrStyleTitle")}
          </p>
          <RadioGroup
            aria-labelledby="activation-qr-style-title"
            className="grid grid-cols-2 gap-2"
            onValueChange={(value) =>
              updateOption(
                "qrStyle",
                value as ActivationQrLabelRenderOptions["qrStyle"],
              )
            }
            value={options.qrStyle}
          >
            <QrStyleOption
              id="qr-style-square"
              label={t("qrStyleSquare")}
              value="SQUARE"
            />
            <QrStyleOption
              id="qr-style-rounded"
              label={t("qrStyleRounded")}
              value="ROUNDED"
            />
          </RadioGroup>
        </div>

        <div className="space-y-2">
          <p
            className="text-sm font-medium text-slate-800 dark:text-slate-200"
            id="activation-qr-color-title"
          >
            {t("qrColorTitle")}
          </p>
          <div className="flex min-h-10 flex-wrap items-center gap-2">
            <RadioGroup
              aria-labelledby="activation-qr-color-title"
              className="flex flex-wrap items-center gap-2"
              disabled={isThermal}
              onValueChange={(value) =>
                updateOption(
                  "foregroundColor",
                  normalizeActivationQrForegroundColor(value),
                )
              }
              value={
                isThermal
                  ? "#000000"
                  : isPresetColor
                    ? options.foregroundColor
                    : ""
              }
            >
              {ACTIVATION_QR_LABEL_FOREGROUND_COLORS.map((color) => {
                const label = t(QR_COLOR_LABEL_KEYS[color]);

                return (
                  <label
                    className="relative flex size-10 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white transition hover:border-slate-400 has-data-[state=checked]:border-slate-950 has-data-[state=checked]:ring-2 has-data-[state=checked]:ring-slate-950/15 has-data-[disabled]:cursor-not-allowed has-data-[disabled]:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:has-data-[state=checked]:border-slate-100"
                    htmlFor={`qr-color-${color.slice(1)}`}
                    key={color}
                    title={label}
                  >
                    <RadioGroupItem
                      aria-label={label}
                      className="sr-only"
                      id={`qr-color-${color.slice(1)}`}
                      value={color}
                    />
                    <span
                      aria-hidden="true"
                      className="size-5 rounded-sm border border-black/10"
                      style={{ backgroundColor: color }}
                    />
                  </label>
                );
              })}
            </RadioGroup>
            <label
              className={`relative flex size-10 cursor-pointer items-center justify-center rounded-md border bg-white transition hover:border-slate-400 focus-within:ring-2 focus-within:ring-slate-950/20 dark:bg-slate-950 dark:focus-within:ring-slate-100/20 ${
                !isPresetColor && !isThermal
                  ? "border-slate-950 ring-2 ring-slate-950/15 dark:border-slate-100"
                  : "border-slate-200 dark:border-slate-700"
              } ${isThermal ? "cursor-not-allowed opacity-50" : ""}`}
              htmlFor="qr-color-custom"
              title={t("qrColorCustom")}
            >
              <input
                aria-describedby="activation-qr-color-error"
                aria-label={t("qrColorCustom")}
                className="sr-only"
                disabled={isThermal}
                id="qr-color-custom"
                onChange={(event) =>
                  updateOption(
                    "foregroundColor",
                    normalizeActivationQrForegroundColor(event.target.value),
                  )
                }
                type="color"
                value={options.foregroundColor}
              />
              <span
                aria-hidden="true"
                className="size-5 rounded-sm border border-black/10"
                style={{
                  backgroundColor: isPresetColor
                    ? "transparent"
                    : options.foregroundColor,
                }}
              />
              <span className="absolute bottom-0.5 right-0.5 flex size-4 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Pencil aria-hidden="true" className="size-2.5" />
              </span>
            </label>
          </div>
          {!hasValidQrColor && !isThermal ? (
            <p
              className="text-xs leading-5 text-red-600 dark:text-red-400"
              id="activation-qr-color-error"
              role="alert"
            >
              {t("qrColorInvalid")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <p
          className="text-sm font-medium text-slate-800 dark:text-slate-200"
          id="activation-qr-size-title"
        >
          {t("qrSizeTitle")}
        </p>
        <RadioGroup
          aria-labelledby="activation-qr-size-title"
          className="grid grid-cols-2 gap-2"
          onValueChange={(value) =>
            updateOption(
              "qrSizeMm",
              value === "AUTO" ? null : qrSizeRange.automatic,
            )
          }
          value={options.qrSizeMm === null ? "AUTO" : "CUSTOM"}
        >
          <QrStyleOption
            id="qr-size-auto"
            label={t("qrSizeAuto")}
            value="AUTO"
          />
          <QrStyleOption
            id="qr-size-custom"
            label={t("qrSizeCustom")}
            value="CUSTOM"
          />
        </RadioGroup>
        {options.qrSizeMm !== null ? (
          <label className="block max-w-56 space-y-1.5 text-sm font-medium">
            {t("qrSizeInput")}
            <Input
              aria-describedby="activation-qr-size-description"
              aria-invalid={!hasValidCustomQrSize}
              max={qrSizeRange.max}
              min={qrSizeRange.min}
              onChange={(event) =>
                updateOption(
                  "qrSizeMm",
                  event.target.value === ""
                    ? Number.NaN
                    : Number(event.target.value),
                )
              }
              step="0.1"
              type="number"
              value={Number.isFinite(options.qrSizeMm) ? options.qrSizeMm : ""}
            />
          </label>
        ) : null}
        <p
          className="text-xs leading-5 text-slate-500 dark:text-slate-400"
          id="activation-qr-size-description"
        >
          {options.qrSizeMm === null
            ? t("qrSizeAutoDescription", { size: qrSizeRange.automatic })
            : t("qrSizeCustomDescription", {
                max: qrSizeRange.max,
                min: qrSizeRange.min,
              })}
        </p>
        {!hasValidCustomQrSize ? (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {t("qrSizeInvalid")}
          </p>
        ) : null}
      </div>

      {isThermal ? (
        <div className="flex gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm leading-5 text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>{t("qrThermalColorNotice")}</p>
        </div>
      ) : null}

      <div className="space-y-3 border-t border-t-slate-200 pt-4 dark:border-t-slate-800">
        <div>
          <p className="text-sm font-semibold text-slate-950 dark:text-slate-50">
            {t("qrContentTitle")}
          </p>
          <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
            {t("qrContentDescription")}
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <QrContentSwitch
            checked={options.showActivationCode}
            id="qr-show-activation-code"
            label={t("qrShowActivationCode")}
            onCheckedChange={(checked) =>
              updateOption("showActivationCode", checked)
            }
          />
          <QrContentSwitch
            checked={options.showExpiryDate}
            id="qr-show-expiry-date"
            label={t("qrShowExpiryDate")}
            onCheckedChange={(checked) =>
              updateOption("showExpiryDate", checked)
            }
          />
          <QrContentSwitch
            checked={options.showScanInstruction}
            id="qr-show-scan-instruction"
            label={t("qrShowScanInstruction")}
            onCheckedChange={(checked) =>
              updateOption("showScanInstruction", checked)
            }
          />
        </div>
      </div>
    </section>
  );
}

function QrStyleOption({
  id,
  label,
  value,
}: {
  id: string;
  label: string;
  value: ActivationQrLabelRenderOptions["qrStyle"] | "AUTO" | "CUSTOM";
}) {
  return (
    <label
      className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-50 has-data-[state=checked]:border-slate-950 has-data-[state=checked]:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/70 dark:has-data-[state=checked]:border-slate-300 dark:has-data-[state=checked]:bg-slate-900/70"
      htmlFor={id}
    >
      <RadioGroupItem id={id} value={value} />
      <span>{label}</span>
    </label>
  );
}

function QrContentSwitch({
  checked,
  id,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  id: string;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label
      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 dark:bg-slate-900/60 dark:text-slate-200"
      htmlFor={id}
    >
      <span>{label}</span>
      <Switch
        checked={checked}
        id={id}
        onCheckedChange={onCheckedChange}
        size="sm"
      />
    </label>
  );
}
