import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateInventoryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cropId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  unitId: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  grade?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  totalQuantity: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  soldQuantity?: number;

  @IsOptional()
  @IsDateString()
  harvestDate?: string;

  @IsOptional()
  @IsDateString()
  expectedSellDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  storageNote?: string;
}

export class UpdateInventoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  grade?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  totalQuantity?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  soldQuantity?: number;

  @IsOptional()
  @IsDateString()
  harvestDate?: string;

  @IsOptional()
  @IsDateString()
  expectedSellDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  storageNote?: string;
}
