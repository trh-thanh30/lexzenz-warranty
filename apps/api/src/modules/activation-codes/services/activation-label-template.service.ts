import { Injectable } from '@nestjs/common';
import type {
  ActivationLabelPrintMode,
  ActivationLabelType,
  ActivationQrLabelRenderOptions,
} from '@repo/shared';
import {
  DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
  DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM,
} from '@repo/shared/constants';
import {
  resolveActivationLabelContentLayout,
  resolveActivationLabelThermalRowWidth,
  type ActivationLabelSize,
} from '@repo/shared/utils';
import {
  resolveQrCodeFontSizePt,
  resolveTextCodeFontSizePt,
} from '@/modules/activation-codes/services/activation-label-text-fit.util';

export {
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
};

export type PrintableActivationLabel = {
  code: string;
  qrSvg?: string;
};

type ActivationLabelRenderOptions = ActivationLabelSize & {
  columnGapMm?: number;
  labelType?: ActivationLabelType;
  labelsPerRow?: number;
  printMode?: ActivationLabelPrintMode;
  renderOptions?: ActivationQrLabelRenderOptions;
};

type ActivationLabelTemplateLayout = ReturnType<
  typeof resolveActivationLabelContentLayout
>;

@Injectable()
export class ActivationLabelTemplateService {
  render(
    batch: { expiresAt: Date },
    labels: PrintableActivationLabel[],
    options: ActivationLabelRenderOptions = {
      labelHeightMm: DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
      labelWidthMm: DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
    },
  ) {
    const labelType = options.labelType ?? 'TEXT';
    const printMode = options.printMode ?? 'A4_SHEET';
    const isThermal = printMode === 'THERMAL_ROLL';
    const labelsPerRow = isThermal
      ? (options.labelsPerRow ?? DEFAULT_ACTIVATION_LABELS_PER_ROW)
      : DEFAULT_ACTIVATION_LABELS_PER_ROW;
    const columnGapMm = isThermal
      ? (options.columnGapMm ?? DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM)
      : DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM;
    const thermalRowWidthMm = resolveActivationLabelThermalRowWidth({
      columnGapMm,
      labelWidthMm: options.labelWidthMm,
      labelsPerRow,
    });
    const renderOptions =
      options.renderOptions ?? DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS;
    const hasQrCopy =
      renderOptions.showActivationCode ||
      renderOptions.showExpiryDate ||
      renderOptions.showScanInstruction;
    const horizontalPaddingMm =
      isThermal && labelType === 'QR'
        ? DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM
        : undefined;
    const layout = resolveTemplateLayout(options, {
      hasCopy: hasQrCopy,
      horizontalPaddingMm,
      qrSizeMm: renderOptions.qrSizeMm,
    });
    const labelsPerPage = isThermal ? labelsPerRow : layout.labelsPerPage;
    const sheets = renderSheets({
      codeWidthMm:
        labelType === 'QR' ? layout.qrCopyWidthMm : layout.innerWidthMm,
      expiresAt: formatDate(batch.expiresAt),
      labels,
      labelsPerPage,
      labelType,
      renderOptions,
    });

    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${buildTemplateStyles(
      layout,
      {
        columnGapMm,
        isThermal,
        labelsPerRow,
        thermalRowWidthMm,
      },
    )}</style></head><body>${sheets}</body></html>`;
  }
}

function resolveTemplateLayout(
  options: ActivationLabelRenderOptions,
  qrOptions: {
    hasCopy: boolean;
    horizontalPaddingMm?: number;
    qrSizeMm: number | null;
  },
): ActivationLabelTemplateLayout {
  return resolveActivationLabelContentLayout(options, qrOptions);
}

function renderSheets(input: {
  codeWidthMm: number;
  expiresAt: string;
  labels: PrintableActivationLabel[];
  labelsPerPage: number;
  labelType: ActivationLabelType;
  renderOptions: ActivationQrLabelRenderOptions;
}) {
  return Array.from(
    { length: Math.ceil(input.labels.length / input.labelsPerPage) },
    (_, index) => {
      const page = input.labels.slice(
        index * input.labelsPerPage,
        (index + 1) * input.labelsPerPage,
      );
      const content = page
        .map((label) =>
          renderLabel(
            label,
            input.labelType,
            input.expiresAt,
            input.codeWidthMm,
            input.renderOptions,
          ),
        )
        .join('');
      return `<section class="sheet">${content}</section>`;
    },
  ).join('');
}

function buildTemplateStyles(
  layout: ActivationLabelTemplateLayout,
  thermalLayout: {
    columnGapMm: number;
    isThermal: boolean;
    labelsPerRow: number;
    thermalRowWidthMm: number;
  },
) {
  const pageSize = thermalLayout.isThermal
    ? `${thermalLayout.thermalRowWidthMm}mm ${layout.labelHeightMm}mm`
    : 'A4';
  const bodyWidth = thermalLayout.isThermal
    ? thermalLayout.thermalRowWidthMm
    : 210;
  const thermalSheetStyle =
    thermalLayout.labelsPerRow === DEFAULT_ACTIVATION_LABELS_PER_ROW
      ? `width:${thermalLayout.thermalRowWidthMm}mm;height:${layout.labelHeightMm}mm`
      : `display:grid;grid-template-columns:repeat(${thermalLayout.labelsPerRow},${layout.labelWidthMm}mm);column-gap:${thermalLayout.columnGapMm}mm;width:${thermalLayout.thermalRowWidthMm}mm;height:${layout.labelHeightMm}mm`;
  const sheetStyle = thermalLayout.isThermal
    ? `${thermalSheetStyle};margin:0;break-after:page;page-break-after:always`
    : `display:grid;grid-template-columns:repeat(${layout.columns},${layout.labelWidthMm}mm);grid-template-rows:repeat(${layout.rows},${layout.labelHeightMm}mm);width:${layout.sheetWidthMm}mm;height:${layout.sheetHeightMm}mm;margin:10mm auto 16.6mm;break-after:page;page-break-after:always`;
  const labelBorder = thermalLayout.isThermal ? 'none' : '.2mm solid #999';

  return `
    @page{size:${pageSize};margin:0}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0}
    body{width:${bodyWidth}mm;font-family:Arial,sans-serif;color:#111}
    .sheet{${sheetStyle}}
    .sheet:last-child{break-after:auto;page-break-after:auto}
    .label{width:${layout.labelWidthMm}mm;height:${layout.labelHeightMm}mm;border:${labelBorder};padding:${layout.verticalPaddingMm}mm ${layout.horizontalPaddingMm}mm;align-items:center;overflow:hidden;line-height:1.1}
    .label--qr{display:grid;grid-template-columns:${layout.qrSizeMm}mm minmax(0,1fr);column-gap:${layout.contentGapMm}mm}
    .label--qr-only{display:flex;justify-content:center}
    .label--text{display:flex}
    .label-qr{width:${layout.qrSizeMm}mm;height:${layout.qrSizeMm}mm;display:flex;align-items:center;justify-content:center;overflow:hidden}
    .label-qr svg{display:block;width:100%;height:100%}
    .label-copy{min-width:0;display:flex;flex:1;flex-direction:column;justify-content:center;overflow:hidden}
    .label-copy strong{font-size:5.5pt;white-space:normal;line-height:1.1}
    .label-copy b{font-size:7pt;letter-spacing:.15px;margin:.6mm 0;white-space:normal;line-height:1.05}
    .label-copy small{font-size:4.8pt;color:#444;white-space:normal;line-height:1.1}
    .label--text .label-copy strong{font-size:7pt}
    .label--text .label-copy b{font-family:"Open Sans",Arial,sans-serif;letter-spacing:0;margin:.8mm 0;white-space:nowrap}
    .label--text .label-copy small{font-size:5pt;white-space:nowrap}
    .label-guide{margin-bottom:.3mm}
  `;
}

function renderLabel(
  label: PrintableActivationLabel,
  labelType: ActivationLabelType,
  expiresAt: string,
  codeWidthMm: number,
  renderOptions: ActivationQrLabelRenderOptions,
) {
  const qrCodeParts = splitQrActivationCode(label.code);
  const codeWidthReference =
    labelType === 'QR'
      ? qrCodeParts.reduce(
          (longest, part) => (part.length > longest.length ? part : longest),
          '',
        )
      : label.code;
  const codeFontSizePt =
    labelType === 'TEXT'
      ? resolveTextCodeFontSizePt(codeWidthReference, codeWidthMm)
      : resolveQrCodeFontSizePt(codeWidthReference, codeWidthMm);
  const codeStyle = ` style="font-size:${codeFontSizePt}pt"`;
  const fitAttributes =
    labelType === 'QR' ? ' data-fit-text data-min-font-size="4"' : '';
  const showActivationCode =
    labelType === 'TEXT' || renderOptions.showActivationCode;
  const showScanInstruction =
    labelType === 'QR' && renderOptions.showScanInstruction;
  const showExpiryDate = labelType === 'TEXT' || renderOptions.showExpiryDate;
  const copyContent = [
    labelType === 'TEXT' ? '<strong>Mã kích hoạt bảo hành</strong>' : '',
    showActivationCode
      ? `<b${fitAttributes}${codeStyle}>${renderActivationCode(label.code, labelType, qrCodeParts)}</b>`
      : '',
    showScanInstruction
      ? '<small class="label-guide">Quét QR để kích hoạt</small>'
      : '',
    showExpiryDate ? `<small>Kích hoạt trước ${expiresAt}</small>` : '',
  ].join('');
  const copy = copyContent
    ? `<div class="label-copy">${copyContent}</div>`
    : '';
  if (labelType === 'QR') {
    const qrClassName = copyContent ? 'label--qr' : 'label--qr-only';
    return `<article class="label ${qrClassName}"><div class="label-qr">${label.qrSvg ?? ''}</div>${copy}</article>`;
  }
  return `<article class="label label--text">${copy}</article>`;
}

function splitQrActivationCode(code: string) {
  const midpoint = Math.ceil(code.length / 2);
  return [code.slice(0, midpoint), code.slice(midpoint)].filter(Boolean);
}

function renderActivationCode(
  code: string,
  labelType: ActivationLabelType,
  qrCodeParts: string[],
) {
  if (labelType === 'TEXT') return escapeHtml(code);
  return qrCodeParts.map(escapeHtml).join('<wbr>');
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(value);
}
