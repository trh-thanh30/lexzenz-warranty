"use client";

import { MAX_ACTIVATION_LABEL_COLUMN_GAP_MM } from "@repo/shared/constants";
import { Input, RadioGroup, RadioGroupItem } from "@repo/ui";
import { Columns2, RectangleHorizontal, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

type ActivationCodeThermalLayoutSettingsProps = {
  columnGapMm: string;
  hasValidLayout: boolean;
  labelsPerRow: number;
  onColumnGapMmChange: (value: string) => void;
  onLabelsPerRowChange: (value: number) => void;
  pageHeightMm: number;
  pageWidthMm: number | null;
};

export function ActivationCodeThermalLayoutSettings({
  columnGapMm,
  hasValidLayout,
  labelsPerRow,
  onColumnGapMmChange,
  onLabelsPerRowChange,
  pageHeightMm,
  pageWidthMm,
}: ActivationCodeThermalLayoutSettingsProps) {
  const t = useTranslations("ActivationCodeBatches");

  return (
    <section
      aria-labelledby="activation-label-thermal-layout-title"
      className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40"
    >
      <div>
        <h3
          className="text-sm font-semibold text-slate-950 dark:text-slate-50"
          id="activation-label-thermal-layout-title"
        >
          {t("thermalLayoutTitle")}
        </h3>
        <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
          {t("thermalLayoutDescription")}
        </p>
      </div>

      <RadioGroup
        aria-labelledby="activation-label-thermal-layout-title"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        onValueChange={(value) => onLabelsPerRowChange(Number(value))}
        value={String(labelsPerRow)}
      >
        <ThermalLayoutOption
          icon={Columns2}
          id="thermal-labels-two-up"
          label={t("thermalTwoLabelsPerRow")}
          value="2"
        />
        <ThermalLayoutOption
          icon={RectangleHorizontal}
          id="thermal-labels-one-up"
          label={t("thermalOneLabelPerRow")}
          value="1"
        />
      </RadioGroup>

      {labelsPerRow === 2 ? (
        <label className="block space-y-1.5 text-sm font-medium">
          {t("thermalColumnGap")}
          <Input
            aria-invalid={!hasValidLayout}
            max={MAX_ACTIVATION_LABEL_COLUMN_GAP_MM}
            min={0}
            onChange={(event) => onColumnGapMmChange(event.target.value)}
            required
            step="0.1"
            type="number"
            value={columnGapMm}
          />
        </label>
      ) : null}

      {hasValidLayout && pageWidthMm !== null ? (
        <p
          className="rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
          role="status"
        >
          {t("thermalPageSize", {
            height: pageHeightMm,
            width: pageWidthMm,
          })}
        </p>
      ) : null}
    </section>
  );
}

function ThermalLayoutOption({
  icon: Icon,
  id,
  label,
  value,
}: {
  icon: LucideIcon;
  id: string;
  label: string;
  value: string;
}) {
  return (
    <label
      className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 transition-colors hover:bg-slate-50 has-data-[state=checked]:border-slate-950 has-data-[state=checked]:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/30 dark:hover:bg-slate-900/70 dark:has-data-[state=checked]:border-slate-300 dark:has-data-[state=checked]:bg-slate-900/70"
      htmlFor={id}
    >
      <RadioGroupItem id={id} value={value} />
      <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-slate-950 dark:text-slate-50">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span>{label}</span>
      </span>
    </label>
  );
}
