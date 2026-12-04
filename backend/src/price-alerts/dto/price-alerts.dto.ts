import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';
import { PriceAlertCondition } from '../entities/price-alert.entity';

export class CreatePriceAlertDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cropId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  mandiId?: number;

  @IsEnum(PriceAlertCondition)
  conditionType!: PriceAlertCondition;

  @IsIn(['kg', 'maund'])
  unitCode!: 'kg' | 'maund';

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  targetPrice!: number;
}
