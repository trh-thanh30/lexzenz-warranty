import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '@/common/response';
import { PermissionService } from '@/common/permissions/permissions.service';
import { WarrantyActivationRequestsRepository } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository';
import { CancelWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/cancel-warranty-activation-request.use-case';
import { RestoreWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/restore-warranty-activation-request.use-case';
import { SoftDeleteWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/soft-delete-warranty-activation-request.use-case';
import { warranty_activation_request_status } from '@prisma/client';

describe('warranty activation request lifecycle use cases', () => {
  const actor = { id: 'admin-id', role: 'ADMIN' };
  const request = {
    created_at: new Date('2026-12-08T01:00:00.000Z'),
    id: 'request-id',
    dealer_id: null,
    request_code: 'WAR-20261208-0001',
    status: warranty_activation_request_status.PENDING,
    deleted_at: null,
    updated_at: new Date('2026-12-08T01:00:00.000Z'),
  };

  function createRepository() {
    const lifecycleRepository = {
      countClaims: jest.fn().mockResolvedValue(0),
      findByIdOrThrow: jest.fn().mockResolvedValue({
        ...request,
        status: warranty_activation_request_status.CANCELLED,
      }),
      findCancellationTarget: jest.fn().mockResolvedValue({
        ...request,
        activated_warranty_id: null,
        activation_code_id: null,
        items: [],
      }),
      markItemsCancelled: jest.fn().mockResolvedValue({ count: 0 }),
      releaseReservedActivationCodes: jest.fn().mockResolvedValue(undefined),
      transitionRequestToCancelled: jest.fn().mockResolvedValue({ count: 1 }),
      voidWarranties: jest.fn().mockResolvedValue({ count: 0 }),
    };
    return {
      findById: jest.fn().mockResolvedValue(request),
      softDelete: jest.fn().mockResolvedValue({
        ...request,
        status: 'CANCELLED',
        deleted_at: new Date(),
      }),
      restore: jest.fn().mockResolvedValue({
        ...request,
        status: 'CANCELLED',
        deleted_at: null,
      }),
      withLifecycleTransaction: jest.fn(
        (work: (repository: typeof lifecycleRepository) => Promise<unknown>) =>
          work(lifecycleRepository),
      ),
      lifecycleRepository,
    };
  }

  function createPermissionService(hasPermission = true) {
    return {
      hasPermission: jest.fn().mockResolvedValue(hasPermission),
    } as unknown as PermissionService;
  }

  it('cancels an open request with a required reason and actor audit', async () => {
    const repository = createRepository();
    const useCase = new CancelWarrantyActivationRequestUseCase(
      repository as unknown as WarrantyActivationRequestsRepository,
      createPermissionService(),
    );

    await useCase.execute('request-id', { reason: 'Khách nhập nhầm' }, actor);

    expect(
      repository.lifecycleRepository.transitionRequestToCancelled,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: actor.id,
        id: 'request-id',
        reason: 'Khách nhập nhầm',
      }),
    );
  });

  it('requires warranty void permission when cancelling an activated request', async () => {
    const repository = createRepository();
    repository.findById.mockResolvedValue({
      ...request,
      status: warranty_activation_request_status.ACTIVATED,
    });
    const permissionService = createPermissionService(false);
    const useCase = new CancelWarrantyActivationRequestUseCase(
      repository as unknown as WarrantyActivationRequestsRepository,
      permissionService,
    );

    await expect(
      useCase.execute('request-id', { reason: 'Khách yêu cầu hủy' }, actor),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(repository.withLifecycleTransaction).not.toHaveBeenCalled();
  });

  it('rejects deleting a non-terminal request', async () => {
    const repository = createRepository();
    const useCase = new SoftDeleteWarrantyActivationRequestUseCase(
      repository as unknown as WarrantyActivationRequestsRepository,
    );

    await expect(
      useCase.execute('request-id', { reason: 'Dữ liệu thử' }, actor),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.softDelete).not.toHaveBeenCalled();
  });

  it('soft deletes a cancelled request', async () => {
    const repository = createRepository();
    repository.findById.mockResolvedValue({
      ...request,
      status: warranty_activation_request_status.CANCELLED,
    });
    const useCase = new SoftDeleteWarrantyActivationRequestUseCase(
      repository as unknown as WarrantyActivationRequestsRepository,
    );

    await useCase.execute('request-id', { reason: 'Dữ liệu thử' }, actor);

    expect(repository.softDelete).toHaveBeenCalledWith({
      actorId: actor.id,
      id: 'request-id',
      reason: 'Dữ liệu thử',
    });
  });

  it('restores a soft deleted request without changing its lifecycle status', async () => {
    const repository = createRepository();
    repository.findById.mockResolvedValue({
      ...request,
      status: warranty_activation_request_status.CANCELLED,
      deleted_at: new Date(),
    });
    const useCase = new RestoreWarrantyActivationRequestUseCase(
      repository as unknown as WarrantyActivationRequestsRepository,
    );

    await useCase.execute('request-id', actor);

    expect(repository.restore).toHaveBeenCalledWith('request-id');
  });

  it('returns not found when the request does not exist', async () => {
    const repository = createRepository();
    repository.findById.mockResolvedValue(null);
    const useCase = new CancelWarrantyActivationRequestUseCase(
      repository as unknown as WarrantyActivationRequestsRepository,
      createPermissionService(),
    );

    await expect(
      useCase.execute('missing', { reason: 'Khách nhập nhầm' }, actor),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
