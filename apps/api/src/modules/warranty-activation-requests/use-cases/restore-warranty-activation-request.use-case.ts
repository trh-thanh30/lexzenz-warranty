import { BadRequestError, NotFoundError } from '@/common/response';
import {
  DealerAccessPolicy,
  type DealerAccessActor,
} from '@/modules/dealers/service/dealer-access.policy';
import { toWarrantyActivationRequestResponse } from '@/modules/warranty-activation-requests/mappers/warranty-activation-request.mapper';
import { WarrantyActivationRequestsRepository } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository';
import { Injectable, Optional } from '@nestjs/common';

@Injectable()
export class RestoreWarrantyActivationRequestUseCase {
  constructor(
    private readonly repository: WarrantyActivationRequestsRepository,
    @Optional() private readonly dealerAccessPolicy?: DealerAccessPolicy,
  ) {}

  async execute(id: string, actor: DealerAccessActor) {
    const request = await this.repository.findById(id);
    if (!request)
      throw new NotFoundError('Warranty activation request not found');
    if (this.dealerAccessPolicy) {
      await this.dealerAccessPolicy.assertCanAccessRecord(
        actor,
        request.dealer_id,
      );
    }
    if (!request.deleted_at) {
      throw new BadRequestError(
        'Warranty activation request is not deleted',
        'BAD_REQUEST',
        {
          code: 'WARRANTY_ACTIVATION_REQUEST_NOT_DELETED',
        },
      );
    }

    return toWarrantyActivationRequestResponse(
      await this.repository.restore(id),
    );
  }
}
