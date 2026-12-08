import { IsString, Length } from 'class-validator';

export class WarrantyActivationRequestActionReasonDto {
  @IsString()
  @Length(3, 1000)
  reason: string;
}
