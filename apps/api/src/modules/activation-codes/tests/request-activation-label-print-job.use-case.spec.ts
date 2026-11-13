import { RequestActivationLabelPrintJobUseCase } from '@/modules/activation-codes/use-cases/request-activation-label-print-job.use-case';

describe('RequestActivationLabelPrintJobUseCase', () => {
  const batches = { findWithCodes: jest.fn() };
  const jobs = {
    create: jest.fn(),
    findByIdempotencyKey: jest.fn(),
    markFailed: jest.fn(),
    markQueued: jest.fn(),
  };
  const queue = { enqueue: jest.fn() };
  const config = { printTemplateVersion: 2 };
  const useCase = new RequestActivationLabelPrintJobUseCase(
    batches as never,
    jobs as never,
    queue as never,
    config as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    batches.findWithCodes.mockResolvedValue({
      id: 'batch-id',
      codes: Array.from({ length: 50 }, (_, index) => ({
        id: `code-${index}`,
      })),
    });
  });

  it('requeues the same persisted job when the previous attempt failed', async () => {
    const failedJob = {
      id: 'print-job-id',
      status: 'FAILED',
      from_index: 1,
      to_index: 50,
    };
    jobs.findByIdempotencyKey.mockResolvedValue(failedJob);
    queue.enqueue.mockResolvedValue({ id: 'bull-job-id' });
    jobs.markQueued.mockResolvedValue({ ...failedJob, status: 'QUEUED' });

    await expect(
      useCase.execute({
        batchId: 'batch-id',
        requestedById: 'admin-id',
      }),
    ).resolves.toMatchObject({ status: 'QUEUED' });

    expect(queue.enqueue).toHaveBeenCalledWith('print-job-id', {
      replaceFailed: true,
    });
    expect(jobs.markQueued).toHaveBeenCalledWith('print-job-id', 'bull-job-id');
    expect(jobs.create).not.toHaveBeenCalled();
  });

  it('returns an existing completed job without enqueuing again', async () => {
    const existing = { id: 'print-job-id', status: 'COMPLETED' };
    jobs.findByIdempotencyKey.mockResolvedValue(existing);

    await expect(
      useCase.execute({
        batchId: 'batch-id',
        requestedById: 'admin-id',
      }),
    ).resolves.toBe(existing);

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      'activation-labels-v2-TEXT-A4_SHEET-batch-id-1-50-45.7x16.9',
    );
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('creates a different print job after activation codes change prefix', async () => {
    batches.findWithCodes.mockResolvedValue({
      id: 'batch-id',
      code_revision: 2,
      codes: Array.from({ length: 50 }, (_, index) => ({
        id: `code-${index}`,
      })),
    });
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'new-print-job-id' });
    jobs.markQueued.mockResolvedValue({
      id: 'new-print-job-id',
      status: 'QUEUED',
    });
    queue.enqueue.mockResolvedValue({ id: 'new-bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      requestedById: 'admin-id',
    });

    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey:
          'activation-labels-v2-TEXT-A4_SHEET-batch-id-1-50-45.7x16.9-r2',
      }),
    );
  });

  it('creates a new job when only a pre-versioned completed PDF exists', async () => {
    const oldKey = 'activation-labels-batch-id-1-50-45.7x16.9';
    const oldJob = { id: 'old-print-job-id', status: 'COMPLETED' };
    jobs.findByIdempotencyKey.mockImplementation((key: string) =>
      Promise.resolve(key === oldKey ? oldJob : null),
    );
    jobs.create.mockResolvedValue({ id: 'new-print-job-id' });
    jobs.markQueued.mockResolvedValue({
      id: 'new-print-job-id',
      status: 'QUEUED',
    });
    queue.enqueue.mockResolvedValue({ id: 'new-bull-job-id' });

    await expect(
      useCase.execute({
        batchId: 'batch-id',
        requestedById: 'admin-id',
      }),
    ).resolves.toMatchObject({ id: 'new-print-job-id', status: 'QUEUED' });

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      'activation-labels-v2-TEXT-A4_SHEET-batch-id-1-50-45.7x16.9',
    );
    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey:
          'activation-labels-v2-TEXT-A4_SHEET-batch-id-1-50-45.7x16.9',
        labelType: 'TEXT',
        printMode: 'A4_SHEET',
      }),
    );
    expect(queue.enqueue).toHaveBeenCalledWith('new-print-job-id');
  });

  it('uses an injected template version to create a distinct print job', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'version-3-job-id' });
    jobs.markQueued.mockResolvedValue({
      id: 'version-3-job-id',
      status: 'QUEUED',
    });
    queue.enqueue.mockResolvedValue({ id: 'bull-job-id' });
    const versionThreeUseCase = new RequestActivationLabelPrintJobUseCase(
      batches as never,
      jobs as never,
      queue as never,
      { printTemplateVersion: 3 } as never,
    );

    await versionThreeUseCase.execute({
      batchId: 'batch-id',
      requestedById: 'admin-id',
    });

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      'activation-labels-v3-TEXT-A4_SHEET-batch-id-1-50-45.7x16.9',
    );
    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey:
          'activation-labels-v3-TEXT-A4_SHEET-batch-id-1-50-45.7x16.9',
        labelType: 'TEXT',
        printMode: 'A4_SHEET',
        templateVersion: 3,
      }),
    );
  });

  it('ensures an existing queued job is still present in BullMQ', async () => {
    const existing = { id: 'print-job-id', status: 'QUEUED' };
    jobs.findByIdempotencyKey.mockResolvedValue(existing);
    queue.enqueue.mockResolvedValue({ id: 'print-job-id' });

    await expect(
      useCase.execute({
        batchId: 'batch-id',
        requestedById: 'admin-id',
      }),
    ).resolves.toBe(existing);

    expect(queue.enqueue).toHaveBeenCalledWith('print-job-id');
    expect(jobs.create).not.toHaveBeenCalled();
  });

  it('persists custom label dimensions and scopes idempotency to the layout', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'print-job-id' });
    jobs.markQueued.mockResolvedValue({ id: 'print-job-id', status: 'QUEUED' });
    queue.enqueue.mockResolvedValue({ id: 'bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      labelHeightMm: 20,
      labelWidthMm: 40,
      requestedById: 'admin-id',
    });

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      'activation-labels-v2-TEXT-A4_SHEET-batch-id-1-50-40x20',
    );
    expect(jobs.create).toHaveBeenCalledWith({
      batchId: 'batch-id',
      columnGapMm: 0,
      from: 1,
      idempotencyKey: 'activation-labels-v2-TEXT-A4_SHEET-batch-id-1-50-40x20',
      labelHeightMm: 20,
      labelWidthMm: 40,
      labelsPerRow: 1,
      labelType: 'TEXT',
      printMode: 'A4_SHEET',
      renderOptions: {
        foregroundColor: '#000000',
        qrSizeMm: null,
        qrStyle: 'SQUARE',
        showActivationCode: true,
        showExpiryDate: true,
        showScanInstruction: true,
      },
      requestedById: 'admin-id',
      templateVersion: 2,
      to: 50,
    });
  });

  it('creates a distinct thermal-roll job with the requested label size', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'thermal-job-id' });
    jobs.markQueued.mockResolvedValue({
      id: 'thermal-job-id',
      print_mode: 'THERMAL_ROLL',
      status: 'QUEUED',
    });
    queue.enqueue.mockResolvedValue({ id: 'thermal-bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      labelHeightMm: 30,
      labelWidthMm: 50,
      printMode: 'THERMAL_ROLL',
      requestedById: 'admin-id',
    });

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      'activation-labels-v2-TEXT-THERMAL_ROLL-batch-id-1-50-50x30',
    );
    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey:
          'activation-labels-v2-TEXT-THERMAL_ROLL-batch-id-1-50-50x30',
        labelType: 'TEXT',
        printMode: 'THERMAL_ROLL',
      }),
    );
  });

  it('persists a two-up thermal layout and scopes idempotency to it', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'two-up-job-id' });
    jobs.markQueued.mockResolvedValue({
      id: 'two-up-job-id',
      status: 'QUEUED',
    });
    queue.enqueue.mockResolvedValue({ id: 'two-up-bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      columnGapMm: 1.5,
      labelHeightMm: 22,
      labelWidthMm: 35,
      labelsPerRow: 2,
      printMode: 'THERMAL_ROLL',
      requestedById: 'admin-id',
    });

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      'activation-labels-v2-TEXT-THERMAL_ROLL-batch-id-1-50-35x22-2up-1.5gap',
    );
    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        columnGapMm: 1.5,
        idempotencyKey:
          'activation-labels-v2-TEXT-THERMAL_ROLL-batch-id-1-50-35x22-2up-1.5gap',
        labelsPerRow: 2,
      }),
    );
  });

  it.each([
    {
      columnGapMm: 0,
      labelHeightMm: 22,
      labelWidthMm: 35,
      labelsPerRow: 2,
      printMode: 'A4_SHEET',
    },
    {
      columnGapMm: -1,
      labelHeightMm: 22,
      labelWidthMm: 35,
      labelsPerRow: 2,
      printMode: 'THERMAL_ROLL',
    },
    {
      columnGapMm: 1,
      labelHeightMm: 22,
      labelWidthMm: 100,
      labelsPerRow: 2,
      printMode: 'THERMAL_ROLL',
    },
  ])('rejects an invalid thermal row layout %#', async (input) => {
    await expect(
      useCase.execute({
        batchId: 'batch-id',
        requestedById: 'admin-id',
        ...input,
      } as never),
    ).rejects.toMatchObject({
      code: 'ACTIVATION_LABEL_THERMAL_LAYOUT_INVALID',
    });

    expect(jobs.create).not.toHaveBeenCalled();
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('rejects an unsupported print mode before creating a job', async () => {
    await expect(
      useCase.execute({
        batchId: 'batch-id',
        printMode: 'DIRECT_PRINTER',
        requestedById: 'admin-id',
      } as never),
    ).rejects.toMatchObject({ code: 'ACTIVATION_LABEL_PRINT_MODE_INVALID' });

    expect(jobs.create).not.toHaveBeenCalled();
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('creates a distinct QR job and includes the label type in idempotency', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'qr-job-id' });
    jobs.markQueued.mockResolvedValue({ id: 'qr-job-id', status: 'QUEUED' });
    queue.enqueue.mockResolvedValue({ id: 'qr-bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      labelType: 'QR',
      requestedById: 'admin-id',
    });

    expect(jobs.findByIdempotencyKey).toHaveBeenCalledWith(
      expect.stringMatching(
        /^activation-labels-v2-QR-A4_SHEET-batch-id-1-50-45\.7x16\.9-[a-f0-9]{12}$/,
      ),
    );
    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        labelType: 'QR',
        renderOptions: {
          foregroundColor: '#000000',
          qrSizeMm: null,
          qrStyle: 'SQUARE',
          showActivationCode: true,
          showExpiryDate: true,
          showScanInstruction: true,
        },
      }),
    );
  });

  it('creates a distinct QR job when its render options change', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'qr-job-id' });
    jobs.markQueued.mockResolvedValue({ id: 'qr-job-id', status: 'QUEUED' });
    queue.enqueue.mockResolvedValue({ id: 'qr-bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      labelType: 'QR',
      renderOptions: {
        foregroundColor: '#B91C1C',
        qrStyle: 'ROUNDED',
        showActivationCode: false,
        showExpiryDate: true,
        showScanInstruction: false,
      },
      requestedById: 'admin-id',
    } as never);

    const idempotencyKey = jobs.findByIdempotencyKey.mock.calls[0]?.[0];
    expect(idempotencyKey).toMatch(
      /^activation-labels-v2-QR-A4_SHEET-batch-id-1-50-45\.7x16\.9-[a-f0-9]{12}$/,
    );
    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey,
        renderOptions: {
          foregroundColor: '#B91C1C',
          qrSizeMm: null,
          qrStyle: 'ROUNDED',
          showActivationCode: false,
          showExpiryDate: true,
          showScanInstruction: false,
        },
      }),
    );
  });

  it('rejects an unsupported label type before creating a job', async () => {
    await expect(
      useCase.execute({
        batchId: 'batch-id',
        labelType: 'BARCODE',
        requestedById: 'admin-id',
      } as never),
    ).rejects.toMatchObject({ code: 'ACTIVATION_LABEL_TYPE_INVALID' });

    expect(jobs.create).not.toHaveBeenCalled();
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('forces QR output to black for thermal printing', async () => {
    jobs.findByIdempotencyKey.mockResolvedValue(null);
    jobs.create.mockResolvedValue({ id: 'thermal-qr-job-id' });
    jobs.markQueued.mockResolvedValue({
      id: 'thermal-qr-job-id',
      status: 'QUEUED',
    });
    queue.enqueue.mockResolvedValue({ id: 'thermal-qr-bull-job-id' });

    await useCase.execute({
      batchId: 'batch-id',
      labelType: 'QR',
      printMode: 'THERMAL_ROLL',
      renderOptions: { foregroundColor: '#B91C1C' },
      requestedById: 'admin-id',
    });

    expect(jobs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        renderOptions: expect.objectContaining({
          foregroundColor: '#000000',
        }),
      }),
    );
  });

  it('rejects unsupported QR render options before creating a job', async () => {
    await expect(
      useCase.execute({
        batchId: 'batch-id',
        labelType: 'QR',
        renderOptions: { foregroundColor: '#FFFFFF' },
        requestedById: 'admin-id',
      } as never),
    ).rejects.toMatchObject({
      code: 'ACTIVATION_QR_LABEL_RENDER_OPTIONS_INVALID',
    });

    expect(jobs.create).not.toHaveBeenCalled();
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('rejects a custom QR size that does not fit the selected label', async () => {
    await expect(
      useCase.execute({
        batchId: 'batch-id',
        labelType: 'QR',
        renderOptions: { qrSizeMm: 20 },
        requestedById: 'admin-id',
      }),
    ).rejects.toMatchObject({ code: 'ACTIVATION_QR_LABEL_SIZE_INVALID' });

    expect(jobs.create).not.toHaveBeenCalled();
  });

  it('rejects label dimensions that cannot render legibly in the A4 area', async () => {
    await expect(
      useCase.execute({
        batchId: 'batch-id',
        labelHeightMm: 10,
        labelWidthMm: 20,
        requestedById: 'admin-id',
      }),
    ).rejects.toMatchObject({ code: 'ACTIVATION_LABEL_SIZE_INVALID' });

    expect(jobs.create).not.toHaveBeenCalled();
    expect(queue.enqueue).not.toHaveBeenCalled();
  });
});
