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
import { DataSource, Repository } from 'typeorm';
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
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';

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
