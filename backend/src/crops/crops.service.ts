import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  CreateCropDto,
  CreateCropUnitDto,
  ListCropsQueryDto,
  UpdateCropDto,
  UpdateCropUnitDto,
} from './dto/crops.dto';
import { CropUnit } from './entities/crop-unit.entity';
import { Crop } from './entities/crop.entity';

@Injectable()
export class CropsService {
  constructor(
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(CropUnit)
    private readonly cropUnitsRepository: Repository<CropUnit>,
    private readonly dataSource: DataSource,
  ) {}

  async listCrops(
    query: ListCropsQueryDto,
    includeInactive = false,
  ): Promise<Crop[]> {
    const qb = this.cropsRepository
      .createQueryBuilder('crop')
      .leftJoinAndSelect('crop.units', 'unit')
      .orderBy('crop.nameEn', 'ASC')
      .addOrderBy('unit.baseUnitFactor', 'ASC');

    if (!includeInactive) {
      qb.andWhere('crop.active = :active', { active: true });
    }

    if (query.category?.trim()) {
      qb.andWhere('LOWER(crop.category) = :category', {
        category: query.category.trim().toLowerCase(),
      });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(crop.nameEn) LIKE :term OR LOWER(crop.nameUr) LIKE :term OR LOWER(crop.category) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findById(id: number): Promise<Crop> {
    const crop = await this.cropsRepository.findOne({
      where: { id },
      relations: ['units'],
    });
    if (!crop) {
      throw new NotFoundException('Crop not found');
    }
    return crop;
  }

  async createCrop(dto: CreateCropDto): Promise<Crop> {
    const nameEn = dto.nameEn.trim();
    const existing = await this.cropsRepository.findOne({
      where: { nameEn },
    });
    if (existing) {
      throw new ConflictException(`Crop "${nameEn}" already exists`);
    }

    const createdId = await this.dataSource.transaction(async (manager) => {
      const crop = manager.create(Crop, {
        nameEn,
        nameUr: dto.nameUr?.trim() || null,
        category: dto.category.trim(),
        active: dto.active ?? true,
      });
      const savedCrop = await manager.save(Crop, crop);

      const unitsToCreate =
        dto.units && dto.units.length > 0
          ? dto.units
          : [
              { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: 1 },
              {
                unitCode: 'maund',
                unitLabel: 'Maund (40 kg)',
                baseUnitFactor: 40,
              },
            ];

      const seenCodes = new Set<string>();
      for (const u of unitsToCreate) {
        const normalizedCode = u.unitCode.trim().toLowerCase();
        if (seenCodes.has(normalizedCode)) continue;
        seenCodes.add(normalizedCode);

        const unit = manager.create(CropUnit, {
          cropId: savedCrop.id,
          unitCode: normalizedCode,
          unitLabel: u.unitLabel.trim(),
          baseUnitFactor: u.baseUnitFactor.toFixed(4),
        });
        await manager.save(CropUnit, unit);
      }

      return savedCrop.id;
    });

    return this.findById(createdId);
  }

  async updateCrop(id: number, dto: UpdateCropDto): Promise<Crop> {
    const crop = await this.findById(id);

    if (dto.nameEn !== undefined) {
      const trimmed = dto.nameEn.trim();
      if (trimmed !== crop.nameEn) {
        const duplicate = await this.cropsRepository.findOne({
          where: { nameEn: trimmed },
        });
        if (duplicate && duplicate.id !== crop.id) {
          throw new ConflictException(`Crop "${trimmed}" already exists`);
        }
      }
      crop.nameEn = trimmed;
    }

    if (dto.nameUr !== undefined) {
      crop.nameUr = dto.nameUr.trim() || null;
    }
    if (dto.category !== undefined) {
      crop.category = dto.category.trim();
    }
    if (dto.active !== undefined) {
      crop.active = dto.active;
    }

    await this.cropsRepository.save(crop);
    return this.findById(id);
  }

  async addCropUnit(cropId: number, dto: CreateCropUnitDto): Promise<CropUnit> {
    await this.findById(cropId);
    const unitCode = dto.unitCode.trim().toLowerCase();

    const existing = await this.cropUnitsRepository.findOne({
      where: { cropId, unitCode },
    });
    if (existing) {
      throw new ConflictException(
        `Unit "${unitCode}" already exists for this crop`,
      );
    }

    const unit = this.cropUnitsRepository.create({
      cropId,
      unitCode,
      unitLabel: dto.unitLabel.trim(),
      baseUnitFactor: dto.baseUnitFactor.toFixed(4),
    });
    return this.cropUnitsRepository.save(unit);
  }

  async updateCropUnit(
    cropId: number,
    unitId: number,
    dto: UpdateCropUnitDto,
  ): Promise<CropUnit> {
    const unit = await this.cropUnitsRepository.findOne({
      where: { id: unitId, cropId },
    });
    if (!unit) {
      throw new NotFoundException('Crop unit not found');
    }

    if (dto.unitLabel !== undefined) {
      unit.unitLabel = dto.unitLabel.trim();
    }
    if (dto.baseUnitFactor !== undefined) {
      unit.baseUnitFactor = dto.baseUnitFactor.toFixed(4);
    }

    return this.cropUnitsRepository.save(unit);
  }
}
