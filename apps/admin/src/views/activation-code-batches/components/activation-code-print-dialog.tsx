"use client";

import { useToast } from "@/src/hooks/use-toast";
import type { ActivationCodeBatchListItem } from "@/src/services/activation-codes/activation-code-batches.types";
import { activationCodesService } from "@/src/services/activation-codes/activation-codes.service";
import {
  formatDate,
  type ActivationCodePrintJob,
  type ActivationLabelPrintMode,
  type ActivationLabelType,
  type ActivationQrLabelRenderOptions,
} from "@repo/shared";
import {
  ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM,
  ACTIVATION_LABEL_PRINTABLE_WIDTH_MM,
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
  MIN_ACTIVATION_LABEL_HEIGHT_MM,
  MIN_ACTIVATION_LABEL_WIDTH_MM,
  DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
  DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM,
  DEFAULT_ACTIVATION_THERMAL_QR_SIZE_MM,
} from "@repo/shared/constants";
import {
  isActivationQrForegroundColorValid,
  isActivationLabelSizeValid,
  isActivationLabelThermalLayoutValid,
  isActivationQrSizeValid,
  resolveActivationLabelLayout,
  resolveActivationLabelThermalRowWidth,
  resolveActivationQrSizeRange,
} from "@repo/shared/utils";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  RadioGroup,
  RadioGroupItem,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { useMutation } from "@tanstack/react-query";
import {
  File,
  Info,
  Loader2,
  Printer,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_ADMIN_THERMAL_LABEL_HEIGHT_MM,
  DEFAULT_ADMIN_THERMAL_LABEL_WIDTH_MM,
  DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW,
} from "../activation-code-batches.constants";
import { ActivationCodeLabelPreview } from "./activation-code-label-preview";
import { ActivationCodeQrLabelSettings } from "./activation-code-qr-label-settings";
import { ActivationCodeThermalLayoutSettings } from "./activation-code-thermal-layout-settings";

export type ActivationCodePrintDialogProps = {
  batch: ActivationCodeBatchListItem;
  onJobRequested: (
    batch: ActivationCodeBatchListItem,
    job: ActivationCodePrintJob,
  ) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function ActivationCodePrintDialog({
  ...props
}: ActivationCodePrintDialogProps) {
  return <ActivationCodePrintFormDialog {...props} labelType="TEXT" />;
}

export function ActivationCodePrintFormDialog({
  batch,
  labelType,
  onJobRequested,
  onOpenChange,
  open,
}: ActivationCodePrintDialogProps & { labelType: ActivationLabelType }) {
  const t = useTranslations("ActivationCodeBatches");
  const locale = useLocale();
  const toast = useToast();
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState(String(batch.quantity));
  const [printMode, setPrintMode] =
    useState<ActivationLabelPrintMode>("A4_SHEET");
  const [labelsPerRow, setLabelsPerRow] = useState(
    DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW,
  );
  const [columnGapMm, setColumnGapMm] = useState(
    String(DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM),
  );
  const [labelWidthMm, setLabelWidthMm] = useState(
    String(DEFAULT_ACTIVATION_LABEL_WIDTH_MM),
  );
  const [labelHeightMm, setLabelHeightMm] = useState(
    String(DEFAULT_ACTIVATION_LABEL_HEIGHT_MM),
  );
  const [qrRenderOptions, setQrRenderOptions] =
    useState<ActivationQrLabelRenderOptions>({
      ...DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
    });

  const resetForm = useCallback(() => {
    setFrom("1");
    setTo(String(batch.quantity));
    setPrintMode("A4_SHEET");
    setLabelsPerRow(DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW);
    setColumnGapMm(String(DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM));
    setLabelWidthMm(String(DEFAULT_ACTIVATION_LABEL_WIDTH_MM));
    setLabelHeightMm(String(DEFAULT_ACTIVATION_LABEL_HEIGHT_MM));
    setQrRenderOptions({ ...DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS });
  }, [batch.quantity]);

  useEffect(() => {
    if (open) resetForm();
  }, [open, resetForm]);

  const handlePrintModeChange = (value: ActivationLabelPrintMode) => {
    setPrintMode(value);

    if (value === "THERMAL_ROLL") {
      setLabelWidthMm(String(DEFAULT_ADMIN_THERMAL_LABEL_WIDTH_MM));
      setLabelHeightMm(String(DEFAULT_ADMIN_THERMAL_LABEL_HEIGHT_MM));
      setLabelsPerRow(DEFAULT_ADMIN_THERMAL_LABELS_PER_ROW);
      setColumnGapMm(String(DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM));
      setQrRenderOptions((current) => ({
        ...current,
        qrSizeMm:
          labelType === "QR"
            ? DEFAULT_ACTIVATION_THERMAL_QR_SIZE_MM
            : current.qrSizeMm,
      }));
      return;
    }

    setLabelWidthMm(String(DEFAULT_ACTIVATION_LABEL_WIDTH_MM));
    setLabelHeightMm(String(DEFAULT_ACTIVATION_LABEL_HEIGHT_MM));
    setQrRenderOptions((current) => ({ ...current, qrSizeMm: null }));
  };

  const parsedLabelWidthMm = Number(labelWidthMm);
  const parsedLabelHeightMm = Number(labelHeightMm);
  const parsedColumnGapMm =
    columnGapMm.trim() === "" ? Number.NaN : Number(columnGapMm);
  const parsedFrom = Number(from);
  const parsedTo = Number(to);
  const hasValidRange =
    Number.isInteger(parsedFrom) &&
    Number.isInteger(parsedTo) &&
    parsedFrom >= 1 &&
    parsedTo >= parsedFrom &&
    parsedTo <= batch.quantity;
  const selectedCount = hasValidRange ? parsedTo - parsedFrom + 1 : 0;
  const hasValidLabelSize = isActivationLabelSizeValid({
    labelHeightMm: parsedLabelHeightMm,
    labelWidthMm: parsedLabelWidthMm,
  });
  const layout = hasValidLabelSize
    ? resolveActivationLabelLayout({
        labelHeightMm: parsedLabelHeightMm,
        labelWidthMm: parsedLabelWidthMm,
      })
    : null;
  const hasValidThermalLayout =
    printMode !== "THERMAL_ROLL" ||
    (hasValidLabelSize &&
      isActivationLabelThermalLayoutValid({
        columnGapMm: parsedColumnGapMm,
        labelWidthMm: parsedLabelWidthMm,
        labelsPerRow,
      }));
  const thermalPageWidthMm =
    printMode === "THERMAL_ROLL" && hasValidThermalLayout
      ? resolveActivationLabelThermalRowWidth({
          columnGapMm: parsedColumnGapMm,
          labelWidthMm: parsedLabelWidthMm,
          labelsPerRow,
        })
      : null;
  const effectiveRenderOptions: ActivationQrLabelRenderOptions =
    printMode === "THERMAL_ROLL"
      ? { ...qrRenderOptions, foregroundColor: "#000000" }
      : qrRenderOptions;
  const hasQrCopy =
    effectiveRenderOptions.showActivationCode ||
    effectiveRenderOptions.showExpiryDate ||
    effectiveRenderOptions.showScanInstruction;
  const qrLabelSize = hasValidLabelSize
    ? { labelHeightMm: parsedLabelHeightMm, labelWidthMm: parsedLabelWidthMm }
    : {
        labelHeightMm: DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
        labelWidthMm: DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
      };
  const thermalQrHorizontalPaddingMm =
    printMode === "THERMAL_ROLL"
      ? DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM
      : undefined;
  const qrSizeRange = resolveActivationQrSizeRange(
    qrLabelSize,
    hasQrCopy,
    thermalQrHorizontalPaddingMm,
  );
  const hasValidQrSize =
    labelType !== "QR" ||
    (hasValidLabelSize &&
      isActivationQrSizeValid(
        effectiveRenderOptions.qrSizeMm,
        qrLabelSize,
        hasQrCopy,
        thermalQrHorizontalPaddingMm,
      ));
  const hasValidQrColor =
    labelType !== "QR" ||
    isActivationQrForegroundColorValid(effectiveRenderOptions.foregroundColor);
  const hasValidQrSettings = hasValidQrSize && hasValidQrColor;
  const requestMutation = useMutation({
    mutationFn: () =>
      activationCodesService.requestPrintJob(
        batch.id,
        {
          columnGapMm:
            printMode === "THERMAL_ROLL"
              ? parsedColumnGapMm
              : DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
          from: Number(from),
          labelHeightMm: parsedLabelHeightMm,
          labelWidthMm: parsedLabelWidthMm,
          labelType,
          labelsPerRow:
            printMode === "THERMAL_ROLL"
              ? labelsPerRow
              : DEFAULT_ACTIVATION_LABELS_PER_ROW,
          printMode,
          to: Number(to),
        },
        labelType === "QR"
          ? { renderOptions: effectiveRenderOptions }
          : undefined,
      ),
    onError: () => toast.error(t("printError")),
    onSuccess: (job) => {
      onJobRequested(batch, job);
      onOpenChange(false);
      toast.info(t("printRequested"));
    },
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[min(calc(100vw-2rem),42rem)] flex-col overflow-hidden md:max-w-2xl">
        <DialogTitle className="text-base font-semibold">
          {t(labelType === "QR" ? "qrPrintTitle" : "printTitle")}
        </DialogTitle>
        <DialogDescription className="mt-1 text-sm font-medium text-slate-500">
          {t(labelType === "QR" ? "qrPrintDescription" : "printDescription", {
            batch: batch.batchCode,
          })}
        </DialogDescription>
        <form
          className="mt-5 flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            requestMutation.mutate();
          }}
        >
          <Tabs
            className="flex min-h-0 flex-1 flex-col"
            defaultValue="settings"
          >
            <TabsList className="grid h-auto w-full shrink-0 grid-cols-2">
              <TabsTrigger className="min-h-11 sm:min-h-9" value="settings">
                {t("printSettingsTab")}
              </TabsTrigger>
              <TabsTrigger className="min-h-11 sm:min-h-9" value="preview">
                {t("printPreviewTab")}
              </TabsTrigger>
            </TabsList>
            <TabsContent
              className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 duration-200 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-bottom-1 motion-reduce:animate-none"
              value="settings"
            >
              <section
                aria-labelledby="activation-label-print-mode-title"
                className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800 dark:bg-slate-900/40"
              >
                <h3
                  className="text-sm font-semibold text-slate-950 dark:text-slate-50"
                  id="activation-label-print-mode-title"
                >
                  {t("printModeTitle")}
                </h3>
                <RadioGroup
                  aria-describedby="activation-label-print-mode-description"
                  aria-labelledby="activation-label-print-mode-title"
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  onValueChange={(value) =>
                    handlePrintModeChange(value as ActivationLabelPrintMode)
                  }
                  value={printMode}
                >
                  <PrintModeOption
                    icon={File}
                    id="print-mode-a4"
                    label={t("printModeA4")}
                    value="A4_SHEET"
                  />
                  <PrintModeOption
                    icon={Printer}
                    id="print-mode-thermal"
                    label={t("printModeThermal")}
                    value="THERMAL_ROLL"
                  />
                </RadioGroup>
                <p
                  className="text-sm leading-5 text-slate-500 dark:text-slate-400"
                  id="activation-label-print-mode-description"
                >
                  {t(
                    printMode === "A4_SHEET"
                      ? "printModeA4Description"
                      : "printModeThermalDescription",
                  )}
                </p>
              </section>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  {t("printFrom")}
                  <Input
                    max={batch.quantity}
                    min={1}
                    onChange={(event) => setFrom(event.target.value)}
                    aria-invalid={!hasValidRange}
                    required
                    type="number"
                    value={from}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  {t("printTo")}
                  <Input
                    max={batch.quantity}
                    min={1}
                    onChange={(event) => setTo(event.target.value)}
                    aria-invalid={!hasValidRange}
                    required
                    type="number"
                    value={to}
                  />
                </label>
              </div>
              {!hasValidRange ? (
                <p
                  className="text-sm text-red-600 dark:text-red-400"
                  role="alert"
                >
                  {t("printRangeInvalid", { count: batch.quantity })}
                </p>
              ) : null}

              {labelType === "QR" ? (
                <ActivationCodeQrLabelSettings
                  onChange={setQrRenderOptions}
                  options={qrRenderOptions}
                  printMode={printMode}
                  qrSizeRange={qrSizeRange}
                />
              ) : null}

              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                    {t("printSizeTitle")}
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {printMode === "A4_SHEET"
                      ? t("printSizeDescription", {
                          height: DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
                          width: DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
                        })
                      : t("printThermalSizeDescription", {
                          height: DEFAULT_ADMIN_THERMAL_LABEL_HEIGHT_MM,
                          width: DEFAULT_ADMIN_THERMAL_LABEL_WIDTH_MM,
                        })}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-sm font-medium">
                    {t("printLabelWidth")}
                    <Input
                      max={ACTIVATION_LABEL_PRINTABLE_WIDTH_MM}
                      min={MIN_ACTIVATION_LABEL_WIDTH_MM}
                      onChange={(event) => setLabelWidthMm(event.target.value)}
                      required
                      step="0.01"
                      type="number"
                      value={labelWidthMm}
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">
                    {t("printLabelHeight")}
                    <Input
                      max={ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM}
                      min={MIN_ACTIVATION_LABEL_HEIGHT_MM}
                      onChange={(event) => setLabelHeightMm(event.target.value)}
                      required
                      step="0.01"
                      type="number"
                      value={labelHeightMm}
                    />
                  </label>
                </div>
                {printMode === "THERMAL_ROLL" ? (
                  <ActivationCodeThermalLayoutSettings
                    columnGapMm={columnGapMm}
                    hasValidLayout={hasValidThermalLayout}
                    labelsPerRow={labelsPerRow}
                    onColumnGapMmChange={setColumnGapMm}
                    onLabelsPerRowChange={(value) => {
                      setLabelsPerRow(value);
                      if (value === DEFAULT_ACTIVATION_LABELS_PER_ROW) {
                        setColumnGapMm(
                          String(DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM),
                        );
                      }
                    }}
                    pageHeightMm={parsedLabelHeightMm}
                    pageWidthMm={thermalPageWidthMm}
                  />
                ) : null}
                {!layout ? (
                  <p
                    className="text-sm text-red-600 dark:text-red-400"
                    role="alert"
                  >
                    {t("printLayoutInvalid")}
                  </p>
                ) : !hasValidThermalLayout ? (
                  <p
                    className="text-sm text-red-600 dark:text-red-400"
                    role="alert"
                  >
                    {t("thermalLayoutInvalid")}
                  </p>
                ) : hasValidRange && printMode === "A4_SHEET" ? (
                  <p
                    className="rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                    role="status"
                  >
                    {t("printLayoutPreview", {
                      columns: layout.columns,
                      count: layout.labelsPerPage,
                      rows: layout.rows,
                      sheets: Math.ceil(selectedCount / layout.labelsPerPage),
                    })}
                  </p>
                ) : hasValidRange ? (
                  <p
                    className="rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                    role="status"
                  >
                    {t("printThermalPreview", {
                      count: selectedCount,
                      labelsPerRow,
                      pages: Math.ceil(selectedCount / labelsPerRow),
                    })}
                  </p>
                ) : null}
                <div className="flex gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <Info
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-300"
                  />
                  <div className="space-y-1 text-sm leading-5 text-slate-600 dark:text-slate-300">
                    <p>{t("printScaleGuidance")}</p>
                    {printMode === "THERMAL_ROLL" ? (
                      <p>{t("printThermalDriverGuidance")}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </TabsContent>
            <TabsContent
              className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1 duration-200 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-bottom-1 motion-reduce:animate-none"
              value="preview"
            >
              {layout && hasValidThermalLayout && hasValidQrSettings ? (
                <ActivationCodeLabelPreview
                  columnGapMm={parsedColumnGapMm}
                  expiresAt={formatDate(batch.expiresAt, { locale })}
                  labelHeightMm={parsedLabelHeightMm}
                  labelWidthMm={parsedLabelWidthMm}
                  labelsPerRow={labelsPerRow}
                  labelType={labelType}
                  printMode={printMode}
                  renderOptions={effectiveRenderOptions}
                />
              ) : (
                <p
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                  role="alert"
                >
                  {t(
                    !layout
                      ? "printLayoutInvalid"
                      : !hasValidThermalLayout
                        ? "thermalLayoutInvalid"
                        : !hasValidQrColor
                          ? "qrColorInvalid"
                          : "qrSizeInvalid",
                  )}
                </p>
              )}
            </TabsContent>
          </Tabs>
          <div className="mt-4 flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <Button
              disabled={requestMutation.isPending}
              onClick={resetForm}
              type="button"
              variant="secondary"
            >
              <RotateCcw className="size-4" />
              {t("restoreDefaults")}
            </Button>
            <div className="flex justify-end gap-2">
              <Button
                disabled={requestMutation.isPending}
                onClick={() => onOpenChange(false)}
                type="button"
                variant="secondary"
              >
                {t("cancel")}
              </Button>
              <Button
                disabled={
                  requestMutation.isPending ||
                  !layout ||
                  !hasValidThermalLayout ||
                  !hasValidRange ||
                  !hasValidQrSettings
                }
                type="submit"
              >
                {requestMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Printer className="size-4" />
                )}
                {t("printSubmit")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PrintModeOption({
  icon: Icon,
  id,
  label,
  value,
}: {
  icon: LucideIcon;
  id: string;
  label: string;
  value: ActivationLabelPrintMode;
}) {
  return (
    <label
      className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50 has-data-[state=checked]:border-slate-950 has-data-[state=checked]:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/70 dark:has-data-[state=checked]:border-slate-300 dark:has-data-[state=checked]:bg-slate-900/70"
      htmlFor={id}
    >
      <RadioGroupItem id={id} value={value} />
      <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-slate-950 dark:text-slate-50">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
    </label>
  );
}
