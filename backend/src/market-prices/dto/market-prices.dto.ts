import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PriceObservationStatus } from '../entities/market-price.entity';

export class CreateMarketPriceDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cropId: number;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  mandiId: number;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  unitId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  grade: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  price: number;

  @IsDateString()
  observedAt: string;

  @IsString()
  @MinLength(3)
  @MaxLength(150)
  source: string;
}

export class ReviewMarketPriceDto {
  @IsIn([
    PriceObservationStatus.VERIFIED,
    PriceObservationStatus.REJECTED,
    PriceObservationStatus.FLAGGED,
  ])
  status:
    | PriceObservationStatus.VERIFIED
    | PriceObservationStatus.REJECTED
    | PriceObservationStatus.FLAGGED;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reviewNote?: string;
}

export class ListMarketPricesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cropId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  mandiId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  unitId?: number;

  @IsOptional()
  @IsString()
  grade?: string;

  @IsOptional()
  @IsEnum(PriceObservationStatus)
  status?: PriceObservationStatus;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  latestOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  limit?: number;
}

export class PriceHistoryQueryDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cropId: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  mandiId?: number;

  @IsOptional()
  @IsString()
  grade?: string;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includeUnverified?: boolean;
}

export class SyncWfpDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  monthsBack?: number;
}

export class ImportCsvPricesDto {
  @IsString()
  @MinLength(10)
  csvText: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  defaultSource?: string;

  @IsOptional()
  @IsBoolean()
  autoVerify?: boolean;
}
