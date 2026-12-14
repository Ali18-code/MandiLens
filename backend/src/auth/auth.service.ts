import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { DataSource, IsNull, Repository } from 'typeorm';
import {
  PreferredLanguage,
  UserRole,
  UserStatus,
  VerificationStatus,
} from '../common/enums/user.enums';
import { BuyerProfile } from '../users/entities/buyer-profile.entity';
import { FarmerProfile } from '../users/entities/farmer-profile.entity';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { PasswordResetToken } from './entities/password-reset-token.entity';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

interface RefreshTokenPayload {
  sub: number;
  type: 'refresh';
}

@Injectable()
export class AuthService {
  private static readonly BCRYPT_ROUNDS = 12;

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(PasswordResetToken)
    private readonly resetTokensRepository: Repository<PasswordResetToken>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email?.trim().toLowerCase() || null;
    const phone = dto.phone?.trim() || null;

    if (!email && !phone) {
      throw new BadRequestException(
        'Provide at least an email address or a phone number',
      );
    }

    if (email) {
      const existingEmail = await this.usersRepository.findOne({
        where: { email },
      });
      if (existingEmail) {
        throw new ConflictException('Email is already registered');
      }
    }

    if (phone) {
      const existingPhone = await this.usersRepository.findOne({
        where: { phone },
      });
      if (existingPhone) {
        throw new ConflictException('Phone number is already registered');
      }
    }

    const passwordHash = await bcrypt.hash(
      dto.password,
      AuthService.BCRYPT_ROUNDS,
    );

    const createdUserId = await this.dataSource.transaction(async (manager) => {
      const user = manager.create(User, {
        name: dto.name.trim(),
        email,
        phone,
        passwordHash,
        role: dto.role,
        status: UserStatus.ACTIVE,
        preferredLanguage: dto.preferredLanguage ?? PreferredLanguage.EN,
        verificationStatus: VerificationStatus.UNVERIFIED,
      });
      const savedUser = await manager.save(User, user);

      if (dto.role === UserRole.FARMER) {
        const farmerProfile = manager.create(FarmerProfile, {
          userId: savedUser.id,
          farmName: dto.farmName?.trim() || null,
          district: dto.district?.trim() || null,
          showPhonePublicly: false,
        });
        await manager.save(FarmerProfile, farmerProfile);
      } else if (dto.role === UserRole.BUYER) {
        const buyerProfile = manager.create(BuyerProfile, {
          userId: savedUser.id,
          businessName: dto.businessName?.trim() || null,
          businessType: dto.businessType?.trim() || null,
          district: dto.district?.trim() || null,
          verificationStatus: VerificationStatus.UNVERIFIED,
          showPhonePublicly: false,
        });
        await manager.save(BuyerProfile, buyerProfile);
      }

      return savedUser.id;
    });

    const user = await this.usersService.findByIdWithProfile(createdUserId);
    const tokens = await this.issueAndStoreTokens(user);
    return { ...tokens, user };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const rawIdentifier = dto.identifier.trim();
    const normalizedEmail = rawIdentifier.toLowerCase();

    const userWithSecret = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email OR user.phone = :phone', {
        email: normalizedEmail,
        phone: rawIdentifier,
      })
      .getOne();

    if (!userWithSecret) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      userWithSecret.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (userWithSecret.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(
        'Your account is suspended. Contact an administrator for assistance.',
      );
    }

    const user = await this.usersService.findByIdWithProfile(userWithSecret.id);
    const tokens = await this.issueAndStoreTokens(user);
    return { ...tokens, user };
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthResponse> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        dto.refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const userWithRefresh = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.refreshTokenHash')
      .where('user.id = :id', { id: Number(payload.sub) })
      .getOne();

    if (!userWithRefresh || !userWithRefresh.refreshTokenHash) {
      throw new UnauthorizedException('Session has expired; please sign in again');
    }

    if (userWithRefresh.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Your account is suspended');
    }

    const tokenMatches = await bcrypt.compare(
      dto.refreshToken,
      userWithRefresh.refreshTokenHash,
    );
    if (!tokenMatches) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findByIdWithProfile(userWithRefresh.id);
    const tokens = await this.issueAndStoreTokens(user);
    return { ...tokens, user };
  }

  async logout(userId: number): Promise<{ message: string }> {
    await this.usersRepository.update(
      { id: userId },
      { refreshTokenHash: null },
    );
    return { message: 'Signed out successfully' };
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from your current password',
      );
    }

    const userWithSecret = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!userWithSecret) {
      throw new UnauthorizedException('User account not found');
    }

    const matches = await bcrypt.compare(
      dto.currentPassword,
      userWithSecret.passwordHash,
    );
    if (!matches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newHash = await bcrypt.hash(
      dto.newPassword,
      AuthService.BCRYPT_ROUNDS,
    );
    await this.usersRepository.update(
      { id: userId },
      { passwordHash: newHash },
    );
    return { message: 'Password updated successfully' };
  }

  async requestPasswordReset(
    dto: ForgotPasswordDto,
  ): Promise<{ message: string; expiresInMinutes: number; demoResetCode?: string }> {
    const raw = dto.identifier.trim();
    const isEmail = raw.includes('@');
    const user = await this.usersRepository.findOne({
      where: isEmail ? { email: raw.toLowerCase() } : { phone: raw },
    });

    // Always return generic message to avoid user enumeration
    if (!user || user.status !== UserStatus.ACTIVE) {
      return {
        message:
          'If an active account matches that email or phone, a 6-digit reset code has been generated.',
        expiresInMinutes: 15,
      };
    }

    // Invalidate any previous unused reset codes for this user
    await this.resetTokensRepository.update(
      { userId: user.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );

    const code = String(randomInt(100000, 1000000));
    const codeHash = await bcrypt.hash(code, AuthService.BCRYPT_ROUNDS);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.resetTokensRepository.save(
      this.resetTokensRepository.create({
        userId: user.id,
        codeHash,
        expiresAt,
        usedAt: null,
      }),
    );

    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    return {
      message:
        'A 6-digit password reset code has been generated and is valid for 15 minutes.',
      expiresInMinutes: 15,
      ...(isProd ? {} : { demoResetCode: code }),
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const raw = dto.identifier.trim();
    const isEmail = raw.includes('@');
    const user = await this.usersRepository.findOne({
      where: isEmail ? { email: raw.toLowerCase() } : { phone: raw },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    const latestToken = await this.resetTokensRepository.findOne({
      where: { userId: user.id, usedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });

    if (!latestToken || latestToken.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Reset code has expired; request a new one');
    }

    const codeValid = await bcrypt.compare(
      dto.code.trim(),
      latestToken.codeHash,
    );
    if (!codeValid) {
      throw new BadRequestException('Invalid reset code');
    }

    const newHash = await bcrypt.hash(
      dto.newPassword,
      AuthService.BCRYPT_ROUNDS,
    );

    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        User,
        { id: user.id },
        { passwordHash: newHash, refreshTokenHash: null },
      );
      await manager.update(
        PasswordResetToken,
        { id: latestToken.id },
        { usedAt: new Date() },
      );
    });

    return {
      message: 'Password reset successfully. You can now sign in with your new password.',
    };
  }

  private async issueAndStoreTokens(
    user: User,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessSecret =
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const accessExpiresIn = this.configService.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      '15m',
    );
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: user.id,
          role: user.role,
          email: user.email,
          phone: user.phone,
          type: 'access',
        },
        {
          secret: accessSecret,
          expiresIn: accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      ),
      this.jwtService.signAsync(
        {
          sub: user.id,
          type: 'refresh',
        },
        {
          secret: refreshSecret,
          expiresIn: refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      ),
    ]);

    const refreshTokenHash = await bcrypt.hash(
      refreshToken,
      AuthService.BCRYPT_ROUNDS,
    );
    await this.usersRepository.update(
      { id: user.id },
      { refreshTokenHash },
    );

    return { accessToken, refreshToken };
  }
}
