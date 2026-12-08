import { BadRequestError } from '@/common/response';
import { PermissionService } from '@/common/permissions/permissions.service';
import { WarrantyActivationRequestQueries } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository.queries';
import { WarrantyActivationRequestsRepository } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository';
import { CancelWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/cancel-warranty-activation-request.use-case';
import {
  activation_code_status,
  warranty_activation_request_status,
  warranty_status,
} from '@prisma/client';

describe('WarrantyActivationRequestsRepository lifecycle', () => {
  function createRepository(request: {
    activated_warranty_id: string | null;
    activation_code_id: string | null;
    deleted_at: Date | null;
    id: string;
    items: Array<{
      activation_code_id: string | null;
      warranty_id: string | null;
    }>;
    status: warranty_activation_request_status;
  }) {
    const tx = {
      activationCode: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      warranty: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      warrantyClaim: { count: jest.fn().mockResolvedValue(0) },
      warrantyActivationRequestItem: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      warrantyActivationRequest: {
        findUnique: jest.fn().mockResolvedValue(request),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          ...request,
          created_at: new Date('2026-12-08T01:00:00.000Z'),
          request_code: 'WAR-20261208-0001',
          status: warranty_activation_request_status.CANCELLED,
          updated_at: new Date('2026-12-08T01:00:00.000Z'),
        }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const prisma = {
      warrantyActivationRequest: {
        findFirst: jest.fn().mockResolvedValue(request),
      },
      $transaction: jest.fn(
        (work: (transaction: typeof tx) => Promise<unknown>) => work(tx),
      ),
    };
    const repository = new WarrantyActivationRequestsRepository(
      prisma as never,
      new WarrantyActivationRequestQueries(),
    );
    const permissionService = {
      hasPermission: jest.fn().mockResolvedValue(true),
    } as unknown as PermissionService;
    const useCase = new CancelWarrantyActivationRequestUseCase(
      repository,
      permissionService,
    );

    return { tx, useCase };
  }

  it('releases reserved codes and cancels a pending request atomically', async () => {
    const { tx, useCase } = createRepository({
      activated_warranty_id: null,
      activation_code_id: 'code-1',
      deleted_at: null,
      id: 'request-1',
      items: [{ activation_code_id: 'code-2', warranty_id: null }],
      status: warranty_activation_request_status.PENDING,
    });

    await useCase.execute(
      'request-1',
      { reason: 'Khách nhập nhầm' },
      { id: 'admin-1', role: 'ADMIN' },
    );

    expect(tx.activationCode.updateMany).toHaveBeenCalledTimes(2);
    expect(tx.activationCode.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['code-1', 'code-2'] },
        status: activation_code_status.PENDING_APPROVAL,
        expires_at: { gt: expect.any(Date) },
      },
      data: { status: activation_code_status.AVAILABLE },
    });
    expect(tx.warrantyActivationRequestItem.updateMany).toHaveBeenCalledWith({
      where: { request_id: 'request-1' },
      data: { status: warranty_activation_request_status.CANCELLED },
    });
    expect(tx.warrantyActivationRequest.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'request-1',
        deleted_at: null,
        status: warranty_activation_request_status.PENDING,
      },
      data: expect.objectContaining({
        activation_code_id: null,
        cancel_reason: 'Khách nhập nhầm',
        cancelled_by_id: 'admin-1',
        status: warranty_activation_request_status.CANCELLED,
      }),
    });
  });

  it('voids linked warranties without making used codes reusable', async () => {
    const { tx, useCase } = createRepository({
      activated_warranty_id: 'warranty-1',
      activation_code_id: 'code-1',
      deleted_at: null,
      id: 'request-1',
      items: [{ activation_code_id: 'code-2', warranty_id: 'warranty-2' }],
      status: warranty_activation_request_status.ACTIVATED,
    });
    tx.warranty.updateMany.mockResolvedValue({ count: 2 });

    await useCase.execute(
      'request-1',
      { reason: 'Khách yêu cầu hủy' },
      { id: 'admin-1', role: 'ADMIN' },
    );

    expect(tx.warranty.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['warranty-1', 'warranty-2'] },
        status: { in: [warranty_status.DRAFT, warranty_status.ACTIVE] },
      },
      data: expect.objectContaining({
        status: warranty_status.VOIDED,
        void_reason: 'Khách yêu cầu hủy',
        voided_by_id: 'admin-1',
      }),
    });
    expect(tx.activationCode.updateMany).not.toHaveBeenCalled();
  });

  it('blocks cancelling an activated request with an open claim', async () => {
    const { tx, useCase } = createRepository({
      activated_warranty_id: 'warranty-1',
      activation_code_id: 'code-1',
      deleted_at: null,
      id: 'request-1',
      items: [],
      status: warranty_activation_request_status.ACTIVATED,
    });
    tx.warrantyClaim.count.mockResolvedValue(1);

    await expect(
      useCase.execute(
        'request-1',
        { reason: 'Khách yêu cầu hủy' },
        { id: 'admin-1', role: 'ADMIN' },
      ),
    ).rejects.toMatchObject({
      details: expect.objectContaining({
        code: 'WARRANTY_ACTIVATION_REQUEST_HAS_OPEN_CLAIMS',
      }),
    } satisfies Partial<BadRequestError>);
    expect(tx.warranty.updateMany).not.toHaveBeenCalled();
    expect(tx.warrantyActivationRequest.updateMany).not.toHaveBeenCalled();
  });
});
