import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  MAX_ACTIVATION_CODE_PREFIX_LENGTH,
  MIN_ACTIVATION_CODE_PREFIX_LENGTH,
} from '@repo/shared/constants';
import {
  ACTIVATION_CODE_PREFIX_PATTERN,
  normalizeActivationCodePrefix,
} from '@repo/shared/utils';

export class UpdateActivationCodeBatchDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  batchName: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizeActivationCodePrefix(value) : value,
  )
  @IsString()
  @MinLength(MIN_ACTIVATION_CODE_PREFIX_LENGTH)
  @MaxLength(MAX_ACTIVATION_CODE_PREFIX_LENGTH)
  @Matches(ACTIVATION_CODE_PREFIX_PATTERN)
  prefix?: string;
}
