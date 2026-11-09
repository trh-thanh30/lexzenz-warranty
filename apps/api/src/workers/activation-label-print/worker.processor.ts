import {
  ACTIVATION_LABEL_PRINT_QUEUE,
  ActivationLabelPrintJobData,
} from '@/modules/activation-codes/activation-code-jobs.types';
import { activationCodeConfig } from '@/config';
import { ActivationCodePrintJobsRepository } from '@/modules/activation-codes/repository/activation-code-print-jobs.repository';
import { resolveStoredActivationQrLabelRenderOptions } from '@/modules/activation-codes/utils/activation-label-render-options.util';
import { getActivationCodePrintConcurrency } from '@/config/activation-code.config';
import { CreatePrintableActivationLabelsUseCase } from '@/modules/activation-codes/use-cases/create-printable-activation-labels.use-case';
import { UploadAssetService } from '@/modules/assets/services/upload-asset.service';
import { ASSET_ACCESS_TYPE } from '@/modules/assets/types/assets.types';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
} from '@repo/shared/constants';
import { Job } from 'bullmq';
import { Readable } from 'node:stream';

@Injectable()
@Processor(ACTIVATION_LABEL_PRINT_QUEUE, {
  concurrency: getActivationCodePrintConcurrency(),
})
export class ActivationLabelPrintProcessor extends WorkerHost {
  private readonly logger = new Logger(ActivationLabelPrintProcessor.name);

  constructor(
    private readonly jobs: ActivationCodePrintJobsRepository,
    private readonly renderer: CreatePrintableActivationLabelsUseCase,
    private readonly assets: UploadAssetService,
    @Inject(activationCodeConfig.KEY)
    private readonly config: ConfigType<typeof activationCodeConfig>,
  ) {
    super();
  }

  async process(job: Job<ActivationLabelPrintJobData>): Promise<void> {
    const printJob = await this.jobs.findById(job.data.printJobId);
    if (!printJob) return;

    await this.jobs.markProcessing(printJob.id, job.attemptsMade + 1);
    try {
      if (printJob.template_version !== this.config.printTemplateVersion) {
        throw new Error(
          `Activation label template version mismatch: job v${printJob.template_version}, worker v${this.config.printTemplateVersion}`,
        );
      }
      const result = await this.renderer.execute(printJob.batch_id, {
        columnGapMm:
          printJob.column_gap_mm ?? DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
        from: printJob.from_index,
        labelHeightMm: printJob.label_height_mm,
        labelWidthMm: printJob.label_width_mm,
        labelsPerRow:
          printJob.labels_per_row ?? DEFAULT_ACTIVATION_LABELS_PER_ROW,
        labelType: printJob.label_type,
        printMode: printJob.print_mode,
        renderOptions: resolveStoredActivationQrLabelRenderOptions(
          printJob.render_options,
          printJob.print_mode,
        ),
        onProgress: async (progressPercent) => {
          await Promise.all([
            job.updateProgress(progressPercent),
            this.jobs.markProgress(printJob.id, progressPercent),
          ]);
        },
        to: printJob.to_index,
      });
      const uploaded = await this.assets.upload(
        {
          buffer: result.pdf,
          destination: '',
          encoding: '7bit',
          fieldname: 'file',
          filename: result.filename,
          mimetype: 'application/pdf',
          originalname: result.filename,
          path: '',
          size: result.pdf.byteLength,
          stream: Readable.from(result.pdf),
        },
        {
          accessType: ASSET_ACCESS_TYPE.PRIVATE,
          folder: 'activation-labels',
        },
      );
      await Promise.all([
        job.updateProgress(95),
        this.jobs.markProgress(printJob.id, 95),
      ]);
      await this.jobs.markCompleted(printJob.id, {
        filename: result.filename,
        storageKey: uploaded.path,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const finalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
      if (finalAttempt)
        await this.jobs.markFailed(printJob.id, message, job.attemptsMade + 1);
      this.logger.error(`Print job ${printJob.id} failed: ${message}`);
      throw error;
    }
  }
}
