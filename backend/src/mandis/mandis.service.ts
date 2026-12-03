import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateMandiDto,
  ListMandisQueryDto,
  UpdateMandiDto,
} from './dto/mandis.dto';
import { Mandi } from './entities/mandi.entity';

@Injectable()
export class MandisService {
  constructor(
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
  ) {}

  async listMandis(
    query: ListMandisQueryDto,
    includeInactive = false,
  ): Promise<Mandi[]> {
    const qb = this.mandisRepository
      .createQueryBuilder('mandi')
      .orderBy('mandi.city', 'ASC')
      .addOrderBy('mandi.name', 'ASC');

    if (!includeInactive) {
      qb.andWhere('mandi.active = :active', { active: true });
    }

    if (query.city?.trim()) {
      qb.andWhere('LOWER(mandi.city) = :city', {
        city: query.city.trim().toLowerCase(),
      });
    }

    if (query.district?.trim()) {
      qb.andWhere('LOWER(mandi.district) = :district', {
        district: query.district.trim().toLowerCase(),
      });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(mandi.name) LIKE :term OR LOWER(mandi.city) LIKE :term OR LOWER(mandi.district) LIKE :term OR LOWER(mandi.address) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findById(id: number): Promise<Mandi> {
    const mandi = await this.mandisRepository.findOne({ where: { id } });
    if (!mandi) {
      throw new NotFoundException('Mandi not found');
    }
    return mandi;
  }

  async createMandi(dto: CreateMandiDto): Promise<Mandi> {
    const name = dto.name.trim();
    const city = dto.city.trim();

    const existing = await this.mandisRepository.findOne({
      where: { name, city },
    });
    if (existing) {
      throw new ConflictException(`Mandi "${name}" in ${city} already exists`);
    }

    const mandi = this.mandisRepository.create({
      name,
      city,
      district: dto.district.trim(),
      address: dto.address?.trim() || null,
      latitude: dto.latitude !== undefined ? dto.latitude.toFixed(7) : null,
      longitude: dto.longitude !== undefined ? dto.longitude.toFixed(7) : null,
      active: dto.active ?? true,
    });

    return this.mandisRepository.save(mandi);
  }

  async updateMandi(id: number, dto: UpdateMandiDto): Promise<Mandi> {
    const mandi = await this.findById(id);

    const nextName = dto.name !== undefined ? dto.name.trim() : mandi.name;
    const nextCity = dto.city !== undefined ? dto.city.trim() : mandi.city;

    if (nextName !== mandi.name || nextCity !== mandi.city) {
      const duplicate = await this.mandisRepository.findOne({
        where: { name: nextName, city: nextCity },
      });
      if (duplicate && duplicate.id !== mandi.id) {
        throw new ConflictException(
          `Mandi "${nextName}" in ${nextCity} already exists`,
        );
      }
    }

    mandi.name = nextName;
    mandi.city = nextCity;

    if (dto.district !== undefined) {
      mandi.district = dto.district.trim();
    }
    if (dto.address !== undefined) {
      mandi.address = dto.address.trim() || null;
    }
    if (dto.latitude !== undefined) {
      mandi.latitude = dto.latitude.toFixed(7);
    }
    if (dto.longitude !== undefined) {
      mandi.longitude = dto.longitude.toFixed(7);
    }
    if (dto.active !== undefined) {
      mandi.active = dto.active;
    }

    return this.mandisRepository.save(mandi);
  }
}
