import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UserRole, UserStatus } from '../common/enums/user.enums';
import {
  AdminListUsersDto,
  AdminUpdateUserStatusDto,
} from './dto/admin-users.dto';
import { CreateSavedItemDto } from './dto/saved-item.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { BuyerProfile } from './entities/buyer-profile.entity';
import { FarmerProfile } from './entities/farmer-profile.entity';
import { SavedItemKind, UserSavedItem } from './entities/user-saved-item.entity';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(FarmerProfile)
    private readonly farmerProfilesRepository: Repository<FarmerProfile>,
    @InjectRepository(BuyerProfile)
    private readonly buyerProfilesRepository: Repository<BuyerProfile>,
    @InjectRepository(UserSavedItem)
    private readonly savedItemsRepository: Repository<UserSavedItem>,
    private readonly dataSource: DataSource,
  ) {}

  async findByIdWithProfile(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['farmerProfile', 'buyerProfile'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateOwnProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<User> {
    const user = await this.findByIdWithProfile(userId);

    if (dto.phone !== undefined) {
      const normalizedPhone = dto.phone.trim() || null;
      if (normalizedPhone && normalizedPhone !== user.phone) {
        const existingPhone = await this.usersRepository.findOne({
          where: { phone: normalizedPhone },
        });
        if (existingPhone && existingPhone.id !== user.id) {
          throw new ConflictException('Phone number is already registered');
        }
      }
      user.phone = normalizedPhone;
    }

    if (dto.name !== undefined) {
      const trimmedName = dto.name.trim();
      if (!trimmedName) {
        throw new BadRequestException('Name cannot be empty');
      }
      user.name = trimmedName;
    }

    if (dto.preferredLanguage !== undefined) {
      user.preferredLanguage = dto.preferredLanguage;
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.save(User, user);

      if (user.role === UserRole.FARMER && dto.farmerProfile) {
        let profile = await manager.findOne(FarmerProfile, {
          where: { userId: user.id },
        });
        if (!profile) {
          profile = manager.create(FarmerProfile, { userId: user.id });
        }
        if (dto.farmerProfile.farmName !== undefined) {
          profile.farmName = dto.farmerProfile.farmName.trim() || null;
        }
        if (dto.farmerProfile.district !== undefined) {
          profile.district = dto.farmerProfile.district.trim() || null;
        }
        if (dto.farmerProfile.address !== undefined) {
          profile.address = dto.farmerProfile.address.trim() || null;
        }
        if (dto.farmerProfile.latitude !== undefined) {
          profile.latitude = dto.farmerProfile.latitude.toFixed(7);
        }
        if (dto.farmerProfile.longitude !== undefined) {
          profile.longitude = dto.farmerProfile.longitude.toFixed(7);
        }
        if (dto.farmerProfile.showPhonePublicly !== undefined) {
          profile.showPhonePublicly = dto.farmerProfile.showPhonePublicly;
        }
        await manager.save(FarmerProfile, profile);
      }

      if (user.role === UserRole.BUYER && dto.buyerProfile) {
        let profile = await manager.findOne(BuyerProfile, {
          where: { userId: user.id },
        });
        if (!profile) {
          profile = manager.create(BuyerProfile, { userId: user.id });
        }
        if (dto.buyerProfile.businessName !== undefined) {
          profile.businessName = dto.buyerProfile.businessName.trim() || null;
        }
        if (dto.buyerProfile.businessType !== undefined) {
          profile.businessType = dto.buyerProfile.businessType.trim() || null;
        }
        if (dto.buyerProfile.district !== undefined) {
          profile.district = dto.buyerProfile.district.trim() || null;
        }
        if (dto.buyerProfile.showPhonePublicly !== undefined) {
          profile.showPhonePublicly = dto.buyerProfile.showPhonePublicly;
        }
        await manager.save(BuyerProfile, profile);
      }
    });

    return this.findByIdWithProfile(userId);
  }

  async adminListUsers(query: AdminListUsersDto): Promise<User[]> {
    const qb = this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.farmerProfile', 'farmerProfile')
      .leftJoinAndSelect('user.buyerProfile', 'buyerProfile')
      .orderBy('user.createdAt', 'DESC');

    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }
    if (query.status) {
      qb.andWhere('user.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(user.name) LIKE :term OR LOWER(user.email) LIKE :term OR LOWER(user.phone) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async adminUpdateUserStatus(
    adminId: number,
    targetUserId: number,
    dto: AdminUpdateUserStatusDto,
  ): Promise<User> {
    if (
      dto.status === undefined &&
      dto.verificationStatus === undefined &&
      dto.role === undefined
    ) {
      throw new BadRequestException(
        'Provide at least one field to update (status, verificationStatus, or role)',
      );
    }

    const user = await this.findByIdWithProfile(targetUserId);

    if (adminId === targetUserId) {
      if (dto.status === UserStatus.SUSPENDED) {
        throw new BadRequestException('Admins cannot suspend their own account');
      }
      if (dto.role && dto.role !== UserRole.ADMIN) {
        throw new BadRequestException('Admins cannot remove their own admin role');
      }
    }

    if (dto.status !== undefined) {
      user.status = dto.status;
    }
    if (dto.verificationStatus !== undefined) {
      user.verificationStatus = dto.verificationStatus;
    }
    if (dto.role !== undefined) {
      user.role = dto.role;
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.save(User, user);

      if (dto.verificationStatus !== undefined && user.role === UserRole.BUYER) {
        const buyerProfile = await manager.findOne(BuyerProfile, {
          where: { userId: user.id },
        });
        if (buyerProfile) {
          buyerProfile.verificationStatus = dto.verificationStatus;
          await manager.save(BuyerProfile, buyerProfile);
        }
      }
    });

    return this.findByIdWithProfile(targetUserId);
  }

  async listSavedItems(userId: number, kind?: SavedItemKind) {
    const where: { userId: number; kind?: SavedItemKind } = { userId };
    if (kind) where.kind = kind;
    const rows = await this.savedItemsRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take: 20,
    });
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      label: r.label,
      payload: r.payload,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createSavedItem(userId: number, dto: CreateSavedItemDto) {
    const count = await this.savedItemsRepository.count({
      where: { userId, kind: dto.kind },
    });
    if (count >= 20) {
      throw new BadRequestException(
        'Saved items limit reached (20). Delete an older item first.',
      );
    }
    const saved = await this.savedItemsRepository.save(
      this.savedItemsRepository.create({
        userId,
        kind: dto.kind,
        label: dto.label.trim(),
        payload: dto.payload,
      }),
    );
    return {
      id: saved.id,
      kind: saved.kind,
      label: saved.label,
      payload: saved.payload,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async deleteSavedItem(userId: number, itemId: number) {
    const existing = await this.savedItemsRepository.findOne({
      where: { id: itemId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Saved item not found');
    }
    await this.savedItemsRepository.remove(existing);
    return { deleted: true };
  }
}
