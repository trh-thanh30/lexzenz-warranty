import { BadRequestError, NotFoundError } from '@/common/response';
import { activationCodeConfig } from '@/config';
import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';
import { ActivationCodePrintJobsRepository } from '@/modules/activation-codes/repository/activation-code-print-jobs.repository';
import { ActivationLabelPrintQueueService } from '@/modules/activation-codes/services/activation-label-print-queue.service';
import {
  createActivationQrLabelRenderOptionsFingerprint,
  resolveActivationQrLabelRenderOptions,
} from '@/modules/activation-codes/utils/activation-label-render-options.util';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type {
  ActivationLabelPrintMode,
  ActivationLabelType,
  ActivationQrLabelRenderOptionsInput,
} from '@repo/shared';
import {
  ACTIVATION_LABEL_PRINT_MODES,
  ACTIVATION_LABEL_TYPES,
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
  DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM,
} from '@repo/shared/constants';
import {
  isActivationLabelSizeValid,
  isActivationLabelThermalLayoutValid,
  isActivationQrSizeValid,
} from '@repo/shared/utils';

@Injectable()
export class RequestActivationLabelPrintJobUseCase {
  constructor(
    private readonly batches: ActivationCodeBatchesRepository,
    private readonly jobs: ActivationCodePrintJobsRepository,
    private readonly queue: ActivationLabelPrintQueueService,
    @Inject(activationCodeConfig.KEY)
    private readonly config: ConfigType<typeof activationCodeConfig>,
  ) {}

  async execute(input: {
    batchId: string;
    columnGapMm?: number;
    from?: number;
    labelHeightMm?: number;
    labelWidthMm?: number;
    labelsPerRow?: number;
    labelType?: ActivationLabelType;
    printMode?: ActivationLabelPrintMode;
    renderOptions?: ActivationQrLabelRenderOptionsInput;
    requestedById: string;
    to?: number;
  }) {
    const batch = await this.batches.findWithCodes(input.batchId);
    if (!batch) throw new NotFoundError('Activation code batch not found');

    const from = input.from ?? 1;
    const to = input.to ?? batch.codes.length;
    const labelHeightMm =
      input.labelHeightMm ?? DEFAULT_ACTIVATION_LABEL_HEIGHT_MM;
    const labelWidthMm =
      input.labelWidthMm ?? DEFAULT_ACTIVATION_LABEL_WIDTH_MM;
    const printMode = input.printMode ?? 'A4_SHEET';
    const labelType = input.labelType ?? 'TEXT';
    const labelsPerRow =
      input.labelsPerRow ?? DEFAULT_ACTIVATION_LABELS_PER_ROW;
    const columnGapMm =
      input.columnGapMm ?? DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM;
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 1 ||
      to < from ||
      to > 1000
    ) {
      throw new BadRequestError(
        'Printable label range is invalid',
        'ACTIVATION_LABEL_RANGE_INVALID',
      );
    }
    if (from > batch.codes.length) {
      throw new NotFoundError('No activation codes to print');
    }
    if (!ACTIVATION_LABEL_PRINT_MODES.includes(printMode)) {
      throw new BadRequestError(
        'Activation label print mode is invalid',
        'ACTIVATION_LABEL_PRINT_MODE_INVALID',
      );
    }
    if (!ACTIVATION_LABEL_TYPES.includes(labelType)) {
      throw new BadRequestError(
        'Activation label type is invalid',
        'ACTIVATION_LABEL_TYPE_INVALID',
      );
    }
    if (isActivationLabelSizeValid({ labelHeightMm, labelWidthMm }) === false) {
      throw new BadRequestError(
        'Activation label size is invalid',
        'ACTIVATION_LABEL_SIZE_INVALID',
      );
    }
    const hasDefaultThermalLayout =
      labelsPerRow === DEFAULT_ACTIVATION_LABELS_PER_ROW &&
      columnGapMm === DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM;
    if (
      (printMode !== 'THERMAL_ROLL' && !hasDefaultThermalLayout) ||
      !isActivationLabelThermalLayoutValid({
        columnGapMm,
        labelWidthMm,
        labelsPerRow,
      })
    ) {
      throw new BadRequestError(
        'Activation label thermal layout is invalid',
        'ACTIVATION_LABEL_THERMAL_LAYOUT_INVALID',
      );
    }

    const boundedTo = Math.min(to, batch.codes.length);
    const renderOptions = resolveActivationQrLabelRenderOptions(
      labelType === 'QR' ? input.renderOptions : undefined,
      printMode,
    );
    const hasQrCopy =
      renderOptions.showActivationCode ||
      renderOptions.showExpiryDate ||
      renderOptions.showScanInstruction;
    if (
      labelType === 'QR' &&
      !isActivationQrSizeValid(
        renderOptions.qrSizeMm,
        { labelHeightMm, labelWidthMm },
        hasQrCopy,
        printMode === 'THERMAL_ROLL'
          ? DEFAULT_ACTIVATION_THERMAL_QR_HORIZONTAL_PADDING_MM
          : undefined,
      )
    ) {
      throw new BadRequestError(
        'Activation QR label size is invalid',
        'ACTIVATION_QR_LABEL_SIZE_INVALID',
      );
    }
    const renderOptionsSuffix =
      labelType === 'QR'
        ? `-${createActivationQrLabelRenderOptionsFingerprint(renderOptions)}`
        : '';
    const thermalLayoutSuffix =
      printMode === 'THERMAL_ROLL' && !hasDefaultThermalLayout
        ? `-${labelsPerRow}up-${columnGapMm}gap`
        : '';
    const codeRevisionSuffix =
      batch.code_revision && batch.code_revision > 1
        ? `-r${batch.code_revision}`
        : '';
    const idempotencyKey = `activation-labels-v${this.config.printTemplateVersion}-${labelType}-${printMode}-${input.batchId}-${from}-${boundedTo}-${labelWidthMm}x${labelHeightMm}${thermalLayoutSuffix}${renderOptionsSuffix}${codeRevisionSuffix}`;
    const existing = await this.jobs.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      if (existing.status === 'COMPLETED') return existing;

      if (existing.status !== 'FAILED') {
        await this.queue.enqueue(existing.id);
        return existing;
      }

      const bullJob = await this.queue.enqueue(existing.id, {
        replaceFailed: true,
      });
      return this.jobs.markQueued(existing.id, bullJob.id ?? existing.id);
    }

    let job: Awaited<ReturnType<ActivationCodePrintJobsRepository['create']>>;
    try {
      job = await this.jobs.create({
        batchId: input.batchId,
        columnGapMm,
        from,
        idempotencyKey,
        labelHeightMm,
        labelWidthMm,
        labelsPerRow,
        labelType,
        printMode,
        renderOptions,
        requestedById: input.requestedById,
        templateVersion: this.config.printTemplateVersion,
        to: boundedTo,
      });
    } catch (error) {
      const concurrent = await this.jobs.findByIdempotencyKey(idempotencyKey);
      if (concurrent) return concurrent;
      throw error;
    }

    try {
      const bullJob = await this.queue.enqueue(job.id);
      return await this.jobs.markQueued(job.id, bullJob.id ?? job.id);
    } catch (error) {
      await this.jobs.markFailed(
        job.id,
        error instanceof Error ? error.message : String(error),
        0,
      );
      throw error;
    }
  }
}
