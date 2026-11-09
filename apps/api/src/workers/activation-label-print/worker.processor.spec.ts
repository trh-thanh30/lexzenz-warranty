import { ActivationLabelPrintProcessor } from '@/workers/activation-label-print/worker.processor';

describe('ActivationLabelPrintProcessor', () => {
  const config = { printTemplateVersion: 2 };

  it('renders, uploads and marks a print job completed', async () => {
    const jobs = {
      findById: jest.fn().mockResolvedValue({
        id: 'print-job-id',
        batch_id: 'batch-id',
        column_gap_mm: 1.5,
        from_index: 1,
        label_height_mm: 20,
        label_type: 'QR',
        label_width_mm: 40,
        labels_per_row: 2,
        print_mode: 'THERMAL_ROLL',
        render_options: {
          foregroundColor: '#B91C1C',
          qrStyle: 'ROUNDED',
          showActivationCode: false,
          showExpiryDate: true,
          showScanInstruction: false,
        },
        template_version: 2,
        to_index: 50,
      }),
      markCompleted: jest.fn().mockResolvedValue(undefined),
      markProgress: jest.fn().mockResolvedValue(undefined),
      markProcessing: jest.fn().mockResolvedValue(undefined),
    };
    const renderer = {
      execute: jest
        .fn()
        .mockImplementation(
          async (
            _batchId: string,
            options: { onProgress: (progress: number) => Promise<void> },
          ) => {
            await options.onProgress(40);
            return {
              filename: 'labels.pdf',
              pdf: Buffer.from('%PDF-test'),
            };
          },
        ),
    };
    const assets = {
      upload: jest.fn().mockResolvedValue({ path: 'private/labels.pdf' }),
    };
    const processor = new ActivationLabelPrintProcessor(
      jobs as never,
      renderer as never,
      assets as never,
      config as never,
    );

    await processor.process({
      attemptsMade: 0,
      data: { printJobId: 'print-job-id' },
      opts: { attempts: 3 },
      updateProgress: jest.fn().mockResolvedValue(undefined),
    } as never);

    expect(renderer.execute).toHaveBeenCalledWith(
      'batch-id',
      expect.objectContaining({
        from: 1,
        columnGapMm: 1.5,
        labelHeightMm: 20,
        labelType: 'QR',
        labelWidthMm: 40,
        labelsPerRow: 2,
        printMode: 'THERMAL_ROLL',
        renderOptions: {
          foregroundColor: '#000000',
          qrSizeMm: null,
          qrStyle: 'ROUNDED',
          showActivationCode: false,
          showExpiryDate: true,
          showScanInstruction: false,
        },
        to: 50,
      }),
    );
    expect(assets.upload).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: 'labels.pdf',
        mimetype: 'application/pdf',
      }),
      { accessType: 'PRIVATE', folder: 'activation-labels' },
    );
    expect(jobs.markCompleted).toHaveBeenCalledWith('print-job-id', {
      filename: 'labels.pdf',
      storageKey: 'private/labels.pdf',
    });
    expect(jobs.markProgress).toHaveBeenNthCalledWith(1, 'print-job-id', 40);
    expect(jobs.markProgress).toHaveBeenNthCalledWith(2, 'print-job-id', 95);
  });

  it('marks the job failed only after the final BullMQ attempt', async () => {
    const error = new Error('Chromium unavailable');
    const jobs = {
      findById: jest.fn().mockResolvedValue({
        id: 'print-job-id',
        batch_id: 'batch-id',
        from_index: 1,
        label_height_mm: 16.9,
        label_type: 'TEXT',
        label_width_mm: 45.7,
        print_mode: 'A4_SHEET',
        template_version: 2,
        to_index: 1,
      }),
      markFailed: jest.fn().mockResolvedValue(undefined),
      markProgress: jest.fn().mockResolvedValue(undefined),
      markProcessing: jest.fn().mockResolvedValue(undefined),
    };
    const renderer = { execute: jest.fn().mockRejectedValue(error) };
    const processor = new ActivationLabelPrintProcessor(
      jobs as never,
      renderer as never,
      {} as never,
      config as never,
    );

    await expect(
      processor.process({
        attemptsMade: 2,
        data: { printJobId: 'print-job-id' },
        opts: { attempts: 3 },
        updateProgress: jest.fn().mockResolvedValue(undefined),
      } as never),
    ).rejects.toBe(error);

    expect(jobs.markFailed).toHaveBeenCalledWith(
      'print-job-id',
      'Chromium unavailable',
      3,
    );
  });

  it('does not render a queued job created for a different template version', async () => {
    const jobs = {
      findById: jest.fn().mockResolvedValue({
        id: 'legacy-print-job-id',
        batch_id: 'batch-id',
        from_index: 1,
        label_height_mm: 16.9,
        label_type: 'TEXT',
        label_width_mm: 45.7,
        print_mode: 'A4_SHEET',
        template_version: 1,
        to_index: 1,
      }),
      markFailed: jest.fn().mockResolvedValue(undefined),
      markProcessing: jest.fn().mockResolvedValue(undefined),
    };
    const renderer = { execute: jest.fn() };
    const processor = new ActivationLabelPrintProcessor(
      jobs as never,
      renderer as never,
      {} as never,
      config as never,
    );

    await expect(
      processor.process({
        attemptsMade: 2,
        data: { printJobId: 'legacy-print-job-id' },
        opts: { attempts: 3 },
      } as never),
    ).rejects.toThrow(
      'Activation label template version mismatch: job v1, worker v2',
    );

    expect(renderer.execute).not.toHaveBeenCalled();
    expect(jobs.markFailed).toHaveBeenCalledWith(
      'legacy-print-job-id',
      'Activation label template version mismatch: job v1, worker v2',
      3,
    );
  });
});
