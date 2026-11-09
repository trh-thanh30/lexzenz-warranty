import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import type {
  ActivationLabelPrintMode,
  ActivationLabelType,
} from '@repo/shared';
import {
  ACTIVATION_LABEL_PRINT_MODES,
  ACTIVATION_LABEL_TYPES,
  ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM,
  ACTIVATION_LABEL_PRINTABLE_WIDTH_MM,
  DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM,
  DEFAULT_ACTIVATION_LABELS_PER_ROW,
  MAX_ACTIVATION_LABEL_COLUMN_GAP_MM,
  MAX_ACTIVATION_LABELS_PER_ROW,
  MIN_ACTIVATION_LABEL_HEIGHT_MM,
  MIN_ACTIVATION_LABEL_WIDTH_MM,
} from '@repo/shared/constants';

export class PrintableActivationLabelsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(DEFAULT_ACTIVATION_LABEL_COLUMN_GAP_MM)
  @Max(MAX_ACTIVATION_LABEL_COLUMN_GAP_MM)
  columnGapMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  from?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(MIN_ACTIVATION_LABEL_WIDTH_MM)
  @Max(ACTIVATION_LABEL_PRINTABLE_WIDTH_MM)
  labelWidthMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(MIN_ACTIVATION_LABEL_HEIGHT_MM)
  @Max(ACTIVATION_LABEL_PRINTABLE_HEIGHT_MM)
  labelHeightMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(DEFAULT_ACTIVATION_LABELS_PER_ROW)
  @Max(MAX_ACTIVATION_LABELS_PER_ROW)
  labelsPerRow?: number;

  @IsOptional()
  @IsIn(ACTIVATION_LABEL_PRINT_MODES)
  printMode?: ActivationLabelPrintMode;

  @IsOptional()
  @IsIn(ACTIVATION_LABEL_TYPES)
  labelType?: ActivationLabelType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  to?: number;
}
