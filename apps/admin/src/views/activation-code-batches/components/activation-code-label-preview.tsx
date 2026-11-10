"use client";

import type {
  ActivationLabelPrintMode,
  ActivationLabelType,
  ActivationQrLabelRenderOptions,
} from "@repo/shared";
import {
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
  DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
  DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM,
} from "@repo/shared/constants";
import {
  resolveActivationLabelContentLayout,
  resolveActivationLabelThermalRowWidth,
  resolveQrCodeFontSizePt,
} from "@repo/shared/utils";
import { useTranslations } from "next-intl";

const SAMPLE_ACTIVATION_CODE = "SP-QRPREVIEW2026";
const PREVIEW_MAX_WIDTH_PX = 420;
const PREVIEW_MAX_HEIGHT_PX = 240;
const QR_CODE_MAX_FONT_SIZE_PT = 7;

type ActivationCodeLabelPreviewProps = {
  columnGapMm?: number;
  expiresAt: string;
  labelHeightMm: number;
  labelsPerRow?: number;
  labelType: ActivationLabelType;
  labelWidthMm: number;
  printMode: ActivationLabelPrintMode;
  renderOptions?: ActivationQrLabelRenderOptions;
};

export function ActivationCodeLabelPreview({
  columnGapMm = DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  expiresAt,
  labelHeightMm,
  labelsPerRow = DEFAULT_ACTIVATION_LABELS_PER_ROW,
  labelType,
  labelWidthMm,
  printMode,
  renderOptions = { ...DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS },
}: ActivationCodeLabelPreviewProps) {
  const t = useTranslations("ActivationCodeBatches");
  const isA4 = printMode === "A4_SHEET";
  const previewLabelsPerRow = isA4
    ? DEFAULT_ACTIVATION_LABELS_PER_ROW
    : labelsPerRow;
  const previewColumnGapMm = isA4
    ? DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM
    : columnGapMm;
  const previewRowWidthMm = resolveActivationLabelThermalRowWidth({
    columnGapMm: previewColumnGapMm,
    labelWidthMm,
    labelsPerRow: previewLabelsPerRow,
  });
  const scale = Math.min(
    PREVIEW_MAX_WIDTH_PX / previewRowWidthMm,
    PREVIEW_MAX_HEIGHT_PX / labelHeightMm,
  );
  const previewLabelWidth = Math.round(labelWidthMm * scale);
  const previewHeight = Math.round(labelHeightMm * scale);
  const previewColumnGap = Math.round(previewColumnGapMm * scale);
  const previewRowWidth =
    previewLabelWidth * previewLabelsPerRow +
    previewColumnGap * (previewLabelsPerRow - 1);
  const isQr = labelType === "QR";
  const showActivationCode = !isQr || renderOptions.showActivationCode;
  const showExpiryDate = !isQr || renderOptions.showExpiryDate;
  const showScanInstruction = isQr && renderOptions.showScanInstruction;
  const hasVisibleCopy =
    showActivationCode || showExpiryDate || showScanInstruction;
  const qrCodeParts = splitPreviewActivationCode(SAMPLE_ACTIVATION_CODE);
  const qrCodeWidthReference = qrCodeParts.reduce(
    (longest, part) => (part.length > longest.length ? part : longest),
    "",
  );
  const {
    contentGapMm,
    horizontalPaddingMm,
    qrCopyWidthMm,
    qrSizeMm,
    verticalPaddingMm,
  } = resolveActivationLabelContentLayout(
    {
      labelHeightMm,
      labelWidthMm,
    },
    {
      hasCopy: hasVisibleCopy,
      horizontalPaddingMm:
        !isA4 && isQr
          ? DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM
          : undefined,
      qrSizeMm: renderOptions.qrSizeMm,
    },
  );
  const qrSize = Math.round(qrSizeMm * scale);
  const previewPaddingX = Math.max(
    isA4 ? 8 : 4,
    Math.round(horizontalPaddingMm * scale),
  );
  const previewPaddingY = Math.max(6, Math.round(verticalPaddingMm * scale));
  const baseQrCodeFontSizePx = Math.max(9, Math.min(16, scale * 1.15));
  const qrCodeFontSizePx =
    baseQrCodeFontSizePx *
    (resolveQrCodeFontSizePt(qrCodeWidthReference, qrCopyWidthMm) /
      QR_CODE_MAX_FONT_SIZE_PT);
  const previewTitle = t(isQr ? "printPreviewTitle" : "textPrintPreviewTitle");

  return (
    <section
      aria-labelledby="activation-label-preview-title"
      className="space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            className="text-sm font-semibold text-slate-950 dark:text-slate-50"
            id="activation-label-preview-title"
          >
            {previewTitle}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("printPreviewDescription")}
          </p>
        </div>
        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {t("printPreviewSample")}
        </span>
      </div>

      <figure className="rounded-lg border border-slate-200 bg-slate-100/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex min-h-64 items-center justify-center overflow-hidden">
          <div
            aria-label={`${previewTitle}: ${previewLabelsPerRow} × ${labelWidthMm} × ${labelHeightMm} mm`}
            className="flex shrink-0 items-center overflow-hidden"
            style={{
              gap: previewColumnGap,
              maxWidth: "100%",
              width: previewRowWidth,
            }}
          >
            {Array.from({ length: previewLabelsPerRow }, (_, index) => (
              <div
                aria-hidden={index > 0}
                className={`shrink-0 items-center overflow-hidden bg-white text-slate-950 shadow-sm ${
                  isQr && hasVisibleCopy
                    ? "grid grid-cols-[auto_minmax(0,1fr)]"
                    : "flex justify-center"
                } ${
                  isA4 ? "border border-slate-400" : "border border-transparent"
                }`}
                key={index}
                style={{
                  aspectRatio: `${labelWidthMm} / ${labelHeightMm}`,
                  height: previewHeight,
                  width: previewLabelWidth,
                }}
              >
                {isQr ? (
                  <div
                    className="flex shrink-0 items-center justify-center"
                    style={{
                      height: qrSize,
                      marginLeft: hasVisibleCopy ? previewPaddingX : 0,
                      width: qrSize,
                    }}
                  >
                    <SampleQrCode
                      color={renderOptions.foregroundColor}
                      qrStyle={renderOptions.qrStyle}
                    />
                  </div>
                ) : null}
                {hasVisibleCopy ? (
                  <div
                    className="flex min-w-0 flex-col justify-center overflow-hidden"
                    style={{
                      gap: Math.max(2, Math.round(scale * 0.15)),
                      paddingBottom: previewPaddingY,
                      paddingLeft: isQr
                        ? Math.max(4, Math.round(scale * contentGapMm))
                        : previewPaddingX,
                      paddingRight: previewPaddingX,
                      paddingTop: previewPaddingY,
                    }}
                  >
                    {!isQr ? (
                      <strong
                        className="whitespace-normal font-semibold leading-[1.1]"
                        style={{
                          fontSize: Math.max(8, Math.min(15, scale * 1.05)),
                        }}
                      >
                        {t("printPreviewCodeLabel")}
                      </strong>
                    ) : null}
                    {showActivationCode ? (
                      <b
                        className={
                          isQr
                            ? "whitespace-normal leading-[1.05] tracking-wide"
                            : "whitespace-nowrap leading-tight tracking-wide"
                        }
                        style={{
                          fontSize: isQr
                            ? qrCodeFontSizePx
                            : Math.max(9, Math.min(19, scale * 1.35)),
                        }}
                      >
                        {isQr ? (
                          <>
                            {qrCodeParts[0]}
                            <wbr />
                            {qrCodeParts[1]}
                          </>
                        ) : (
                          SAMPLE_ACTIVATION_CODE
                        )}
                      </b>
                    ) : null}
                    {showScanInstruction ? (
                      <span
                        className="truncate leading-tight text-slate-600"
                        style={{
                          fontSize: Math.max(7, Math.min(11, scale * 0.72)),
                        }}
                      >
                        {t("printPreviewGuide")}
                      </span>
                    ) : null}
                    {showExpiryDate ? (
                      <span
                        className="truncate leading-tight text-slate-600"
                        style={{
                          fontSize: Math.max(7, Math.min(11, scale * 0.72)),
                        }}
                      >
                        {t("printPreviewExpiry", { date: expiresAt })}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <figcaption className="mt-3 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
          {isA4
            ? t("printPreviewA4Caption")
            : t("printPreviewThermalCaption", {
                count: previewLabelsPerRow,
              })}
        </figcaption>
      </figure>
    </section>
  );
}

function splitPreviewActivationCode(code: string) {
  const midpoint = Math.ceil(code.length / 2);
  return [code.slice(0, midpoint), code.slice(midpoint)];
}

function SampleQrCode({
  color,
  qrStyle,
}: {
  color: ActivationQrLabelRenderOptions["foregroundColor"];
  qrStyle: ActivationQrLabelRenderOptions["qrStyle"];
}) {
  const isRounded = qrStyle === "ROUNDED";

  return (
    <svg
      aria-hidden="true"
      className="block size-full"
      shapeRendering={isRounded ? "geometricPrecision" : "crispEdges"}
      viewBox="0 0 25 25"
    >
      <path d="M0 0h25v25H0z" fill="#fff" />
      <path
        d="M2 2.5h7m1 0h1m2 0h1m2 0h7M2 3.5h1m5 0h1m1 0h1m1 0h1m1 0h1m1 0h1m5 0h1M2 4.5h1m1 0h3m1 0h1m2 0h1m1 0h1m2 0h1m1 0h3m1 0h1M2 5.5h1m1 0h3m1 0h1m1 0h1m3 0h1m1 0h1m1 0h3m1 0h1M2 6.5h1m1 0h3m1 0h1m3 0h1m3 0h1m1 0h3m1 0h1M2 7.5h1m5 0h1m2 0h1m4 0h1m5 0h1M2 8.5h7m1 0h1m1 0h1m1 0h1m1 0h7M10 9.5h3M2 10.5h1m1 0h2m1 0h3m1 0h2m3 0h1m2 0h1m1 0h2M5 11.5h3m1 0h1m1 0h1m2 0h1m4 0h1m1 0h1M2 12.5h4m1 0h2m1 0h1m1 0h1m1 0h1m2 0h1m1 0h4M3 13.5h4m3 0h1m1 0h1m1 0h1m1 0h3m1 0h2M2 14.5h1m2 0h1m2 0h1m4 0h1m5 0h2M10 15.5h1m2 0h1m2 0h1m3 0h3M2 16.5h7m1 0h3m6 0h2M2 17.5h1m5 0h1m1 0h2m2 0h2m4 0h1M2 18.5h1m1 0h3m1 0h1m2 0h1m1 0h1m3 0h2m1 0h1M2 19.5h1m1 0h3m1 0h1m1 0h1m1 0h1m2 0h2m2 0h1m1 0h1M2 20.5h1m1 0h3m1 0h1m1 0h1m1 0h1m1 0h1M2 21.5h1m5 0h1m4 0h1m2 0h1m1 0h2M2 22.5h7m1 0h3m3 0h3m1 0h2"
        fill="none"
        stroke={color}
        strokeLinecap={isRounded ? "round" : "butt"}
      />
    </svg>
  );
}
