import { BadRequestError, NotFoundError } from '@/common/response';
import {
  DealerAccessPolicy,
  type DealerAccessActor,
} from '@/modules/dealers/service/dealer-access.policy';
import { WarrantyActivationRequestActionReasonDto } from '@/modules/warranty-activation-requests/dto/warranty-activation-request-action-reason.dto';
import { toWarrantyActivationRequestResponse } from '@/modules/warranty-activation-requests/mappers/warranty-activation-request.mapper';
import { WarrantyActivationRequestsRepository } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository';
import { Injectable, Optional } from '@nestjs/common';
import { warranty_activation_request_status } from '@prisma/client';

@Injectable()
export class SoftDeleteWarrantyActivationRequestUseCase {
  constructor(
    private readonly repository: WarrantyActivationRequestsRepository,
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
        'Warranty activation request is already deleted',
        'BAD_REQUEST',
        {
          code: 'WARRANTY_ACTIVATION_REQUEST_ALREADY_DELETED',
        },
      );
    }
    if (
      request.status !== warranty_activation_request_status.REJECTED &&
      request.status !== warranty_activation_request_status.CANCELLED
    ) {
      throw new BadRequestError(
        'Cancel or reject the request before deleting it',
        'BAD_REQUEST',
        {
          code: 'WARRANTY_ACTIVATION_REQUEST_DELETE_REQUIRES_TERMINAL_STATUS',
          currentStatus: request.status,
        },
      );
    }

    return toWarrantyActivationRequestResponse(
      await this.repository.softDelete({
        actorId: actor.id,
        id,
        reason: dto.reason.trim(),
      }),
    );
  }
}
