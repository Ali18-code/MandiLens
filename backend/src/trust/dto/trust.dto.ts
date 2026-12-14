import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type {
  DisputeStatus,
  DisputeTargetType,
} from '../entities/dispute-report.entity';

export class CreateReviewDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  offerId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  comment?: string;
}

export class CreateDisputeDto {
  @IsIn(['listing', 'offer', 'user'])
  targetType: DisputeTargetType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  targetId: number;

  @IsString()
  @MinLength(3)
  @MaxLength(120)
  reason: string;

  @IsOptional()
  @IsString()
  @MaxLength(600)
  details?: string;
}

export class UpdateDisputeDto {
  @IsIn(['open', 'investigating', 'resolved', 'dismissed'])
  status: DisputeStatus;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  adminNote?: string;
}
