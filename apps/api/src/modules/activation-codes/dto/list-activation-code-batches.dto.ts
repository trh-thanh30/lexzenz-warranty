import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { activation_code_status } from '@prisma/client';
import {
  ACTIVATION_CODE_BATCH_DELETION_STATUSES,
  type ActivationCodeBatchDeletionStatus,
} from '@repo/shared';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export class ListActivationCodeBatchesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  search?: string;

  @IsOptional()
  @IsIn(Object.values(activation_code_status))
  status?: activation_code_status;

  @IsOptional()
  @IsIn(ACTIVATION_CODE_BATCH_DELETION_STATUSES)
  deletionStatus?: ActivationCodeBatchDeletionStatus;
}

export class ListActivationCodesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  search?: string;

  @IsOptional()
  @IsIn(Object.values(activation_code_status))
  status?: activation_code_status;
}
