import { Injectable } from '@nestjs/common';
import type { ActivationLabelPrintMode } from '@repo/shared';
import {
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
} from '@repo/shared/constants';
import {
  resolveActivationLabelLayout,
  type ActivationLabelSize,
} from '@repo/shared/utils';

export const ACTIVATION_LABELS_PER_PAGE = 64;
export {
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
};

export type PrintableActivationLabel = {
  code: string;
  qrSvg: string;
};

type ActivationLabelRenderOptions = ActivationLabelSize & {
  printMode?: ActivationLabelPrintMode;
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
    const layout = resolveActivationLabelLayout(options);
    const printMode = options.printMode ?? 'A4_SHEET';
    const isThermal = printMode === 'THERMAL_ROLL';
    const horizontalPaddingMm = Math.min(
      3,
      Math.round(layout.labelWidthMm * 0.07 * 10) / 10,
    );
    const verticalPaddingMm = Math.min(
      2,
      Math.round(layout.labelHeightMm * 0.12 * 10) / 10,
    );
    const innerWidthMm = layout.labelWidthMm - horizontalPaddingMm * 2;
    const innerHeightMm = layout.labelHeightMm - verticalPaddingMm * 2;
    const qrSizeMm = roundMillimeters(
      Math.min(innerHeightMm, innerWidthMm * 0.42),
    );
    const contentGapMm = roundMillimeters(Math.min(1.2, innerWidthMm * 0.04));
    const expiresAt = formatDate(batch.expiresAt);
    const labelsPerPage = isThermal ? 1 : layout.labelsPerPage;
    const sheets = Array.from(
      { length: Math.ceil(labels.length / labelsPerPage) },
      (_, i) => {
        const page = labels.slice(i * labelsPerPage, (i + 1) * labelsPerPage);
        return `<section class="sheet">${page
          .map(
            (label) =>
              `<article class="label"><div class="label-qr">${label.qrSvg}</div><div class="label-copy"><strong>Mã kích hoạt bảo hành</strong><b>${escapeHtml(label.code)}</b><small class="label-guide">Quét QR để kích hoạt</small><small>Kích hoạt trước ${expiresAt}</small></div></article>`,
          )
          .join('')}</section>`;
      },
    ).join('');

    const pageSize = isThermal
      ? `${layout.labelWidthMm}mm ${layout.labelHeightMm}mm`
      : 'A4';
    const bodyWidth = isThermal ? layout.labelWidthMm : 210;
    const sheetStyle = isThermal
      ? `width:${layout.labelWidthMm}mm;height:${layout.labelHeightMm}mm;margin:0;break-after:page;page-break-after:always`
      : `display:grid;grid-template-columns:repeat(${layout.columns},${layout.labelWidthMm}mm);grid-template-rows:repeat(${layout.rows},${layout.labelHeightMm}mm);width:${layout.sheetWidthMm}mm;height:${layout.sheetHeightMm}mm;margin:10mm auto 16.6mm;break-after:page;page-break-after:always`;
    const labelBorder = isThermal ? 'none' : '.2mm solid #999';

    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>@page{size:${pageSize};margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}body{width:${bodyWidth}mm;font-family:Arial,sans-serif;color:#111}.sheet{${sheetStyle}}.sheet:last-child{break-after:auto;page-break-after:auto}.label{width:${layout.labelWidthMm}mm;height:${layout.labelHeightMm}mm;border:${labelBorder};padding:${verticalPaddingMm}mm ${horizontalPaddingMm}mm;display:grid;grid-template-columns:${qrSizeMm}mm minmax(0,1fr);column-gap:${contentGapMm}mm;align-items:center;overflow:hidden;line-height:1.1}.label-qr{width:${qrSizeMm}mm;height:${qrSizeMm}mm;display:flex;align-items:center;justify-content:center;overflow:hidden}.label-qr svg{display:block;width:100%;height:100%}.label-copy{min-width:0;display:flex;flex-direction:column;justify-content:center;overflow:hidden}.label-copy strong{font-size:5.5pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.label-copy b{font-size:7pt;letter-spacing:.15px;margin:.6mm 0;white-space:nowrap}.label-copy small{font-size:4.8pt;color:#444;white-space:nowrap}.label-guide{margin-bottom:.3mm}</style></head><body>${sheets}</body></html>`;
  }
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
