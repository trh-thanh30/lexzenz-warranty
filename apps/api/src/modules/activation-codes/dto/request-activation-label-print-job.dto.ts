import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import type {
  ActivationQrLabelForegroundColor,
  ActivationQrLabelRenderOptionsInput,
  ActivationQrLabelStyle,
} from '@repo/shared';
import {
  ACTIVATION_QR_LABEL_FOREGROUND_COLORS,
  ACTIVATION_QR_LABEL_STYLES,
} from '@repo/shared/constants';

class ActivationQrLabelRenderOptionsDto implements ActivationQrLabelRenderOptionsInput {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsIn(ACTIVATION_QR_LABEL_FOREGROUND_COLORS)
  foregroundColor?: ActivationQrLabelForegroundColor;

  @IsOptional()
  @IsIn(ACTIVATION_QR_LABEL_STYLES)
  qrStyle?: ActivationQrLabelStyle;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(8)
  qrSizeMm?: number | null;

  @IsOptional()
  @IsBoolean()
  showActivationCode?: boolean;

  @IsOptional()
  @IsBoolean()
  showExpiryDate?: boolean;

  @IsOptional()
  @IsBoolean()
  showScanInstruction?: boolean;
}

export class RequestActivationLabelPrintJobDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => ActivationQrLabelRenderOptionsDto)
  renderOptions?: ActivationQrLabelRenderOptionsDto;
}
