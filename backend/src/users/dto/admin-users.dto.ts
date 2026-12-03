import { IsEnum, IsOptional, IsString } from 'class-validator';
import {
  UserRole,
  UserStatus,
  VerificationStatus,
} from '../../common/enums/user.enums';

export class AdminListUsersDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;
}

export class AdminUpdateUserStatusDto {
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
