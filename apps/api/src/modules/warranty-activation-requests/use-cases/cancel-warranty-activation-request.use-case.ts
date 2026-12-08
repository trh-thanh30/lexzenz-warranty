import { PermissionService } from '@/common/permissions/permissions.service';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '@/common/response';
import {
  DealerAccessPolicy,
  type DealerAccessActor,
} from '@/modules/dealers/service/dealer-access.policy';
import { WarrantyActivationRequestActionReasonDto } from '@/modules/warranty-activation-requests/dto/warranty-activation-request-action-reason.dto';
import { toWarrantyActivationRequestResponse } from '@/modules/warranty-activation-requests/mappers/warranty-activation-request.mapper';
import { WarrantyActivationRequestsRepository } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository';
import { Injectable, Optional } from '@nestjs/common';
import {
  permission_key,
  user_role,
  warranty_activation_request_status,
  warranty_claim_status,
  warranty_status,
} from '@prisma/client';

@Injectable()
export class CancelWarrantyActivationRequestUseCase {
  constructor(
    private readonly repository: WarrantyActivationRequestsRepository,
    private readonly permissionService: PermissionService,
    @Optional() private readonly dealerAccessPolicy?: DealerAccessPolicy,
  ) {}

  async execute(
    id: string,
    dto: WarrantyActivationRequestActionReasonDto,
    actor: DealerAccessActor,
  ) {
    const request = await this.repository.findById(id);
    if (!request)
      throw new NotFoundError('Warranty activation request not found');
    if (this.dealerAccessPolicy) {
      await this.dealerAccessPolicy.assertCanAccessRecord(
        actor,
        request.dealer_id,
      );
    }
    if (request.deleted_at) {
      throw new BadRequestError(
        'Deleted activation request cannot be cancelled',
        'BAD_REQUEST',
        {
          code: 'WARRANTY_ACTIVATION_REQUEST_DELETED',
        },
      );
    }
    if (
      request.status !== warranty_activation_request_status.PENDING &&
      request.status !== warranty_activation_request_status.APPROVED &&
      request.status !== warranty_activation_request_status.ACTIVATED
    ) {
      throw new BadRequestError(
        'Warranty activation request is not eligible for cancellation',
        'BAD_REQUEST',
        {
          code: 'WARRANTY_ACTIVATION_REQUEST_NOT_CANCELLABLE',
          currentStatus: request.status,
        },
      );
    }
    if (
      request.status === warranty_activation_request_status.ACTIVATED &&
      !(await this.permissionService.hasPermission(
        actor.id,
        actor.role as user_role,
        permission_key.WARRANTY_VOID,
      ))
    ) {
      throw new ForbiddenError(
        'Warranty void permission is required to cancel an activated request',
        'WARRANTY_VOID_REQUIRED',
      );
    }

    const reason = dto.reason.trim();
    const cancelled = await this.repository.withLifecycleTransaction(
      async (repository) => {
        const target = await repository.findCancellationTarget(id);
        if (!target) {
          throw new NotFoundError('Warranty activation request not found');
        }
        if (
          target.deleted_at ||
          (target.status !== warranty_activation_request_status.PENDING &&
            target.status !== warranty_activation_request_status.APPROVED &&
            target.status !== warranty_activation_request_status.ACTIVATED)
        ) {
          throw new ConflictError(
            'Warranty activation request status changed during cancellation',
          );
        }

        const cancelledAt = new Date();
        const activationCodeIds = uniqueNonNullIds([
          target.activation_code_id,
          ...target.items.map((item) => item.activation_code_id),
        ]);

        if (target.status === warranty_activation_request_status.ACTIVATED) {
          const warrantyIds = uniqueNonNullIds([
            target.activated_warranty_id,
            ...target.items.map((item) => item.warranty_id),
          ]);
          if (warrantyIds.length === 0) {
            throw new BadRequestError(
              'Activated request has no linked warranty',
              'BAD_REQUEST',
              {
                code: 'WARRANTY_ACTIVATION_REQUEST_WARRANTY_NOT_FOUND',
              },
            );
          }
          const openClaimCount = await repository.countClaims(warrantyIds, [
            warranty_claim_status.SUBMITTED,
            warranty_claim_status.REVIEWING,
            warranty_claim_status.APPROVED,
            warranty_claim_status.IN_REPAIR,
          ]);
          if (openClaimCount > 0) {
            throw new BadRequestError(
              'Warranty activation request has open claims',
              'BAD_REQUEST',
              {
                code: 'WARRANTY_ACTIVATION_REQUEST_HAS_OPEN_CLAIMS',
                openClaimCount,
              },
            );
          }
          const voided = await repository.voidWarranties({
            actorId: actor.id,
            at: cancelledAt,
            ids: warrantyIds,
            reason,
            statuses: [warranty_status.DRAFT, warranty_status.ACTIVE],
          });
          if (voided.count !== warrantyIds.length) {
            throw new BadRequestError(
              'One or more warranties cannot be voided',
              'BAD_REQUEST',
              {
                code: 'WARRANTY_ACTIVATION_REQUEST_WARRANTY_NOT_VOIDABLE',
              },
            );
          }
        } else if (activationCodeIds.length > 0) {
          await repository.releaseReservedActivationCodes(
            activationCodeIds,
            cancelledAt,
          );
        }

        await repository.markItemsCancelled(id);
        const transitioned = await repository.transitionRequestToCancelled({
          actorId: actor.id,
          at: cancelledAt,
          disconnectActivationCode:
            target.status !== warranty_activation_request_status.ACTIVATED,
          expectedStatus: target.status,
          id,
          reason,
        });
        if (transitioned.count !== 1) {
          throw new ConflictError(
            'Warranty activation request status changed during cancellation',
          );
        }
        return repository.findByIdOrThrow(id);
      },
    );

    return toWarrantyActivationRequestResponse(cancelled);
  }
}

function uniqueNonNullIds(ids: Array<string | null>) {
  return Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
}
