import { Injectable } from '@nestjs/common';
import type {
  ActivationLabelPrintMode,
  ActivationLabelType,
} from '@repo/shared';
import {
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
} from '@repo/shared/constants';
import {
  resolveActivationLabelLayout,
  type ActivationLabelSize,
} from '@repo/shared/utils';
import { resolveTextCodeFontSizePt } from '@/modules/activation-codes/services/activation-label-text-fit.util';

export {
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
};

export type PrintableActivationLabel = {
  code: string;
  qrSvg?: string;
};

type ActivationLabelRenderOptions = ActivationLabelSize & {
  labelType?: ActivationLabelType;
  printMode?: ActivationLabelPrintMode;
};

type ActivationLabelTemplateLayout = ReturnType<
  typeof resolveActivationLabelLayout
> & {
  contentGapMm: number;
  horizontalPaddingMm: number;
  innerWidthMm: number;
  qrSizeMm: number;
  verticalPaddingMm: number;
};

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
    const layout = resolveTemplateLayout(options);
    const labelType = options.labelType ?? 'TEXT';
    const printMode = options.printMode ?? 'A4_SHEET';
    const isThermal = printMode === 'THERMAL_ROLL';
    const labelsPerPage = isThermal ? 1 : layout.labelsPerPage;
    const sheets = renderSheets({
      expiresAt: formatDate(batch.expiresAt),
      innerWidthMm: layout.innerWidthMm,
      labels,
      labelsPerPage,
      labelType,
    });

    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${buildTemplateStyles(layout, isThermal)}</style></head><body>${sheets}</body></html>`;
  }
}

function resolveTemplateLayout(
  options: ActivationLabelRenderOptions,
): ActivationLabelTemplateLayout {
  const layout = resolveActivationLabelLayout(options);
  const horizontalPaddingMm = Math.min(
    3,
    roundMillimeters(layout.labelWidthMm * 0.07),
  );
  const verticalPaddingMm = Math.min(
    2,
    roundMillimeters(layout.labelHeightMm * 0.12),
  );
  const innerWidthMm = layout.labelWidthMm - horizontalPaddingMm * 2;
  const innerHeightMm = layout.labelHeightMm - verticalPaddingMm * 2;

  return {
    ...layout,
    contentGapMm: roundMillimeters(Math.min(1.2, innerWidthMm * 0.04)),
    horizontalPaddingMm,
    innerWidthMm,
    qrSizeMm: roundMillimeters(Math.min(innerHeightMm, innerWidthMm * 0.42)),
    verticalPaddingMm,
  };
}

function renderSheets(input: {
  expiresAt: string;
  innerWidthMm: number;
  labels: PrintableActivationLabel[];
  labelsPerPage: number;
  labelType: ActivationLabelType;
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
            input.innerWidthMm,
          ),
        )
        .join('');
      return `<section class="sheet">${content}</section>`;
    },
  ).join('');
}

function buildTemplateStyles(
  layout: ActivationLabelTemplateLayout,
  isThermal: boolean,
) {
  const pageSize = isThermal
    ? `${layout.labelWidthMm}mm ${layout.labelHeightMm}mm`
    : 'A4';
  const bodyWidth = isThermal ? layout.labelWidthMm : 210;
  const sheetStyle = isThermal
    ? `width:${layout.labelWidthMm}mm;height:${layout.labelHeightMm}mm;margin:0;break-after:page;page-break-after:always`
    : `display:grid;grid-template-columns:repeat(${layout.columns},${layout.labelWidthMm}mm);grid-template-rows:repeat(${layout.rows},${layout.labelHeightMm}mm);width:${layout.sheetWidthMm}mm;height:${layout.sheetHeightMm}mm;margin:10mm auto 16.6mm;break-after:page;page-break-after:always`;
  const labelBorder = isThermal ? 'none' : '.2mm solid #999';

  return `
    @page{size:${pageSize};margin:0}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0}
    body{width:${bodyWidth}mm;font-family:Arial,sans-serif;color:#111}
    .sheet{${sheetStyle}}
    .sheet:last-child{break-after:auto;page-break-after:auto}
    .label{width:${layout.labelWidthMm}mm;height:${layout.labelHeightMm}mm;border:${labelBorder};padding:${layout.verticalPaddingMm}mm ${layout.horizontalPaddingMm}mm;align-items:center;overflow:hidden;line-height:1.1}
    .label--qr{display:grid;grid-template-columns:${layout.qrSizeMm}mm minmax(0,1fr);column-gap:${layout.contentGapMm}mm}
    .label--text{display:flex}
    .label-qr{width:${layout.qrSizeMm}mm;height:${layout.qrSizeMm}mm;display:flex;align-items:center;justify-content:center;overflow:hidden}
    .label-qr svg{display:block;width:100%;height:100%}
    .label-copy{min-width:0;display:flex;flex:1;flex-direction:column;justify-content:center;overflow:hidden}
    .label-copy strong{font-size:5.5pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .label-copy b{font-size:7pt;letter-spacing:.15px;margin:.6mm 0;white-space:nowrap}
    .label-copy small{font-size:4.8pt;color:#444;white-space:nowrap}
    .label--text .label-copy strong{font-size:7pt}
    .label--text .label-copy b{font-family:"Open Sans",Arial,sans-serif;letter-spacing:0;margin:.8mm 0;white-space:nowrap}
    .label--text .label-copy small{font-size:5pt}
    .label-guide{margin-bottom:.3mm}
  `;
}

function renderLabel(
  label: PrintableActivationLabel,
  labelType: ActivationLabelType,
  expiresAt: string,
  innerWidthMm: number,
) {
  const codeStyle =
    labelType === 'TEXT'
      ? ` style="font-size:${resolveTextCodeFontSizePt(label.code, innerWidthMm)}pt"`
      : '';
  const copy = `<div class="label-copy"><strong>Mã kích hoạt bảo hành</strong><b${codeStyle}>${escapeHtml(label.code)}</b>${labelType === 'QR' ? '<small class="label-guide">Quét QR để kích hoạt</small>' : ''}<small>Kích hoạt trước ${expiresAt}</small></div>`;
  if (labelType === 'QR') {
    return `<article class="label label--qr"><div class="label-qr">${label.qrSvg ?? ''}</div>${copy}</article>`;
  }
  return `<article class="label label--text">${copy}</article>`;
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

function roundMillimeters(value: number) {
  return Math.round(value * 10) / 10;
}
