import { BadRequestError, NotFoundError } from '@/common/response';
import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';
import { ActivationCodeCryptoService } from '@/modules/activation-codes/services/activation-code-crypto.service';
import { ActivationLabelQrService } from '@/modules/activation-codes/services/activation-label-qr.service';
import {
  ActivationLabelTemplateService,
  type PrintableActivationLabel,
} from '@/modules/activation-codes/services/activation-label-template.service';
import { HtmlPdfRendererService } from '@/modules/warranty-certificates/services/html-pdf-renderer.service';
import { Injectable } from '@nestjs/common';
import type {
  ActivationLabelPrintMode,
  ActivationLabelType,
  ActivationQrLabelRenderOptions,
} from '@repo/shared';
import {
  DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
} from '@repo/shared/constants';

const QR_GENERATION_BATCH_SIZE = 50;
const QR_GENERATION_PROGRESS_START = 25;
const QR_GENERATION_PROGRESS_END = 40;

@Injectable()
export class CreatePrintableActivationLabelsUseCase {
  constructor(
    private readonly repository: ActivationCodeBatchesRepository,
    private readonly crypto: ActivationCodeCryptoService,
    private readonly pdfRenderer: HtmlPdfRendererService,
    private readonly qr: ActivationLabelQrService,
    private readonly template: ActivationLabelTemplateService = new ActivationLabelTemplateService(),
  ) {}

  async execute(
    batchId: string,
    options?: {
      from?: number;
      columnGapMm?: number;
      labelHeightMm?: number;
      labelWidthMm?: number;
      labelsPerRow?: number;
      labelType?: ActivationLabelType;
      printMode?: ActivationLabelPrintMode;
      renderOptions?: ActivationQrLabelRenderOptions;
      to?: number;
      onProgress?: (progressPercent: number) => Promise<void> | void;
    },
  ) {
    const batch = await this.repository.findWithCodes(batchId);
    if (!batch) throw new NotFoundError('Activation code batch not found');

    const from = options?.from ?? 1;
    const to = options?.to ?? batch.codes.length;
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 1 ||
      to < from
    ) {
      throw new BadRequestError(
        'Printable label range is invalid',
        'ACTIVATION_LABEL_RANGE_INVALID',
      );
    }
    const boundedTo = Math.min(batch.codes.length, to);
    const codes = batch.codes.slice(from - 1, boundedTo);
    if (!codes.length) throw new NotFoundError('No activation codes to print');
    const labelType = options?.labelType ?? 'TEXT';
    const renderOptions =
      options?.renderOptions ?? DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS;
    await options?.onProgress?.(QR_GENERATION_PROGRESS_START);

    const labels: PrintableActivationLabel[] = [];
    for (
      let offset = 0;
      offset < codes.length;
      offset += QR_GENERATION_BATCH_SIZE
    ) {
      const codeBatch = codes.slice(offset, offset + QR_GENERATION_BATCH_SIZE);
      labels.push(
        ...(await Promise.all(
          codeBatch.map(async (code) => {
            const decryptedCode = this.crypto.decrypt(code.code_ciphertext);
            return {
              code: decryptedCode,
              qrSvg:
                labelType === 'QR'
                  ? await this.qr.createSvg(decryptedCode, renderOptions)
                  : undefined,
            };
          }),
        )),
      );

      const progress = Math.min(
        QR_GENERATION_PROGRESS_END,
        QR_GENERATION_PROGRESS_START +
          Math.round(
            (labels.length / codes.length) *
              (QR_GENERATION_PROGRESS_END - QR_GENERATION_PROGRESS_START),
          ),
      );
      if (progress < QR_GENERATION_PROGRESS_END) {
        await options?.onProgress?.(progress);
      }
    }
    await options?.onProgress?.(QR_GENERATION_PROGRESS_END);

    const html = this.template.render(
      {
        expiresAt: batch.expires_at,
      },
      labels,
      {
        columnGapMm: options?.columnGapMm,
        labelHeightMm:
          options?.labelHeightMm ?? DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
        labelWidthMm:
          options?.labelWidthMm ?? DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
        labelsPerRow: options?.labelsPerRow,
        labelType,
        printMode: options?.printMode ?? 'A4_SHEET',
        renderOptions,
      },
    );
    const pdf = await this.pdfRenderer.createPdf(html);
    await options?.onProgress?.(80);
    return {
      pdf,
      filename:
        labelType === 'QR'
          ? `${batch.batch_code}-qr-labels.pdf`
          : `${batch.batch_code}-labels.pdf`,
    };
  }
}
