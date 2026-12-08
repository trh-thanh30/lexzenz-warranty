import { WarrantyActivationRequestQueries } from '@/modules/warranty-activation-requests/repository/warranty-activation-requests.repository.queries';
import {
  activation_code_status,
  Prisma,
  warranty_activation_request_status,
  warranty_claim_status,
  warranty_status,
} from '@prisma/client';

export class WarrantyActivationLifecycleTransactionRepository {
  constructor(
    private readonly tx: Prisma.TransactionClient,
    private readonly queries: WarrantyActivationRequestQueries,
  ) {}

  findCancellationTarget(id: string) {
    return this.tx.warrantyActivationRequest.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        deleted_at: true,
        activated_warranty_id: true,
        activation_code_id: true,
        items: {
          select: { activation_code_id: true, warranty_id: true },
        },
      },
    });
  }

  countClaims(warrantyIds: string[], statuses: warranty_claim_status[]) {
    return this.tx.warrantyClaim.count({
      where: {
        warranty_id: { in: warrantyIds },
        status: { in: statuses },
      },
    });
  }

  voidWarranties(input: {
    actorId: string;
    at: Date;
    ids: string[];
    reason: string;
    statuses: warranty_status[];
  }) {
    return this.tx.warranty.updateMany({
      where: {
        id: { in: input.ids },
        status: { in: input.statuses },
      },
      data: {
        status: warranty_status.VOIDED,
        void_reason: input.reason,
        voided_at: input.at,
        voided_by_id: input.actorId,
      },
    });
  }

  async releaseReservedActivationCodes(codeIds: string[], at: Date) {
    const pendingCodes = {
      id: { in: codeIds },
      status: activation_code_status.PENDING_APPROVAL,
    };
    await this.tx.activationCode.updateMany({
      where: { ...pendingCodes, expires_at: { lte: at } },
      data: { status: activation_code_status.EXPIRED },
    });
    await this.tx.activationCode.updateMany({
      where: { ...pendingCodes, expires_at: { gt: at } },
      data: { status: activation_code_status.AVAILABLE },
    });
  }

  markItemsCancelled(requestId: string) {
    return this.tx.warrantyActivationRequestItem.updateMany({
      where: { request_id: requestId },
      data: { status: warranty_activation_request_status.CANCELLED },
    });
  }

  transitionRequestToCancelled(input: {
    actorId: string;
    at: Date;
    disconnectActivationCode: boolean;
    expectedStatus: warranty_activation_request_status;
    id: string;
    reason: string;
  }) {
    return this.tx.warrantyActivationRequest.updateMany({
      where: {
        id: input.id,
        deleted_at: null,
        status: input.expectedStatus,
      },
      data: {
        activation_code_id: input.disconnectActivationCode ? null : undefined,
        cancel_reason: input.reason,
        cancelled_at: input.at,
        cancelled_by_id: input.actorId,
        reviewed_at: input.at,
        reviewed_by_id: input.actorId,
        status: warranty_activation_request_status.CANCELLED,
      },
    });
  }

  findByIdOrThrow(id: string) {
    return this.tx.warrantyActivationRequest.findUniqueOrThrow({
      where: { id },
      include: this.queries.include,
    });
  }
}
