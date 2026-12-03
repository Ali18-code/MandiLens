import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ListCropsQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  category?: string;
}

export class CreateCropUnitDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  unitCode: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  unitLabel: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  baseUnitFactor: number;
}

export class UpdateCropUnitDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  unitLabel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  baseUnitFactor?: number;
}

export class CreateCropDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameEn: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nameUr?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCropUnitDto)
  units?: CreateCropUnitDto[];
}

export class UpdateCropDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nameUr?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
