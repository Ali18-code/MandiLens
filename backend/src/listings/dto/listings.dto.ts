import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ListingStatus } from '../entities/crop-listing.entity';

export class ListListingsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cropId?: number;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  grade?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minQuantity?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;
}

export class CreateListingDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cropId: number;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  unitId: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  quantity: number;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  grade: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  expectedPrice: number;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  location: string;

  @IsOptional()
  @IsDateString()
  availableFrom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  photoUrls?: string[];

  @IsOptional()
  @IsIn([ListingStatus.DRAFT, ListingStatus.PUBLISHED])
  status?: ListingStatus.DRAFT | ListingStatus.PUBLISHED;
}

export class UpdateListingDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  quantity?: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  grade?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  expectedPrice?: number;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  location?: string;

  @IsOptional()
  @IsDateString()
  availableFrom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  photoUrls?: string[];
}

export class UpdateListingStatusDto {
  @IsEnum(ListingStatus)
  status: ListingStatus;
}

export class UploadListingPhotoDto {
  @IsString()
  @MinLength(30)
  dataUrl: string;
}
