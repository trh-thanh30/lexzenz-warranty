import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  Min,
  ValidateBy,
  ValidateNested,
} from 'class-validator';
import type {
  ActivationQrLabelForegroundColor,
  ActivationQrLabelRenderOptionsInput,
  ActivationQrLabelStyle,
} from '@repo/shared';
import { ACTIVATION_QR_LABEL_STYLES } from '@repo/shared/constants';
import { isActivationQrForegroundColorValid } from '@repo/shared/utils';

const IsSafeActivationQrColor = () =>
  ValidateBy({
    name: 'isSafeActivationQrColor',
    validator: {
      defaultMessage: () =>
        'foregroundColor must be a six-digit HEX color with sufficient contrast',
      validate: (value: unknown) => isActivationQrForegroundColorValid(value),
    },
  });

class ActivationQrLabelRenderOptionsDto implements ActivationQrLabelRenderOptionsInput {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsSafeActivationQrColor()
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
