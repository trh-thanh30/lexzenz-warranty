import { ActivationCodePolicyService } from '@/modules/system-config/services/activation-code-policy.service';
import { getEffectiveActivationCodeBatchQuantityPolicy } from '@/modules/activation-codes/utils/activation-code-batch-policy.utils';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GetActivationCodeBatchCreationPolicyUseCase {
  constructor(private readonly policyService: ActivationCodePolicyService) {}

  async execute() {
    const policy = await this.policyService.get();
    return getEffectiveActivationCodeBatchQuantityPolicy(policy);
  }
}
