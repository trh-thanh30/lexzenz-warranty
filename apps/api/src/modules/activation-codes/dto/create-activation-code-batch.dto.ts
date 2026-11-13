import {
  Matches,
  MinLength,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  ACTIVATION_CODE_PREFIX_PATTERN,
  normalizeActivationCodePrefix,
} from '@repo/shared/utils';
import {
  MAX_ACTIVATION_CODE_PREFIX_LENGTH,
  MAX_ACTIVATION_CODES_PER_BATCH,
  MIN_ACTIVATION_CODE_PREFIX_LENGTH,
  MIN_ACTIVATION_CODES_PER_BATCH,
} from '@repo/shared/constants';

export class CreateActivationCodeBatchDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizeActivationCodePrefix(value) : value,
  )
  @IsString()
  @MinLength(MIN_ACTIVATION_CODE_PREFIX_LENGTH)
  @MaxLength(MAX_ACTIVATION_CODE_PREFIX_LENGTH)
  @Matches(ACTIVATION_CODE_PREFIX_PATTERN)
  prefix?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  batchName?: string;

  @IsOptional()
  @IsUUID()
  sourceProductId?: string;

  @IsOptional()
  @IsInt()
  @Min(MIN_ACTIVATION_CODES_PER_BATCH)
  @Max(MAX_ACTIVATION_CODES_PER_BATCH)
  quantity?: number;
}
