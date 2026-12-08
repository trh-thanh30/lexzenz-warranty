import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { warranty_activation_request_status } from '@prisma/client';
import {
  IsIn,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class ListWarrantyActivationRequestsDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(warranty_activation_request_status)
  status?: warranty_activation_request_status;

  @IsOptional()
  @IsString()
  @Length(6, 64)
  @Matches(/^[A-Z0-9-]+$/i)
  warrantyCode?: string;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'DELETED', 'ALL'])
  visibility?: 'ACTIVE' | 'DELETED' | 'ALL';
}
