import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { CreateInventoryDto, UpdateInventoryDto } from './dto/inventory.dto';
import { FarmInventory } from './entities/farm-inventory.entity';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(FarmInventory)
    private readonly inventoryRepository: Repository<FarmInventory>,
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(CropUnit)
    private readonly unitsRepository: Repository<CropUnit>,
  ) {}

  async listMyInventory(farmerId: number) {
    const rows = await this.inventoryRepository.find({
      where: { farmerId },
      relations: ['crop', 'unit'],
      order: { updatedAt: 'DESC' },
    });
    return rows.map((r) => this.toView(r));
  }

  async createItem(farmerId: number, dto: CreateInventoryDto) {
    const crop = await this.cropsRepository.findOne({
      where: { id: dto.cropId },
    });
    if (!crop) throw new NotFoundException('Crop not found');

    const unit = await this.unitsRepository.findOne({
      where: { id: dto.unitId, cropId: dto.cropId },
    });
    if (!unit) throw new BadRequestException('Unit does not belong to crop');

    const sold = dto.soldQuantity ?? 0;
    if (sold > dto.totalQuantity) {
      throw new BadRequestException('Sold quantity cannot exceed total stock');
    }

    const saved = await this.inventoryRepository.save(
      this.inventoryRepository.create({
        farmerId,
        cropId: dto.cropId,
        unitId: dto.unitId,
        grade: dto.grade?.trim() || 'A',
        totalQuantity: dto.totalQuantity.toFixed(2),
        soldQuantity: sold.toFixed(2),
        harvestDate: dto.harvestDate ? dto.harvestDate.slice(0, 10) : null,
        expectedSellDate: dto.expectedSellDate
          ? dto.expectedSellDate.slice(0, 10)
          : null,
        storageNote: dto.storageNote?.trim() || null,
      }),
    );

    const reloaded = await this.inventoryRepository.findOneOrFail({
      where: { id: saved.id },
      relations: ['crop', 'unit'],
    });
    return this.toView(reloaded);
  }

  async updateItem(farmerId: number, id: number, dto: UpdateInventoryDto) {
    const item = await this.inventoryRepository.findOne({
      where: { id },
      relations: ['crop', 'unit'],
    });
    if (!item) throw new NotFoundException('Inventory item not found');
    if (item.farmerId !== farmerId) {
      throw new ForbiddenException('You can only update your own farm inventory');
    }

    const nextTotal =
      dto.totalQuantity !== undefined
        ? dto.totalQuantity
        : Number(item.totalQuantity);
    const nextSold =
      dto.soldQuantity !== undefined
        ? dto.soldQuantity
        : Number(item.soldQuantity);

    if (nextSold > nextTotal) {
      throw new BadRequestException('Sold quantity cannot exceed total stock');
    }

    item.totalQuantity = nextTotal.toFixed(2);
    item.soldQuantity = nextSold.toFixed(2);
    if (dto.grade !== undefined) item.grade = dto.grade.trim() || 'A';
    if (dto.harvestDate !== undefined) {
      item.harvestDate = dto.harvestDate ? dto.harvestDate.slice(0, 10) : null;
    }
    if (dto.expectedSellDate !== undefined) {
      item.expectedSellDate = dto.expectedSellDate
        ? dto.expectedSellDate.slice(0, 10)
        : null;
    }
    if (dto.storageNote !== undefined) {
      item.storageNote = dto.storageNote.trim() || null;
    }

    const saved = await this.inventoryRepository.save(item);
    return this.toView(saved);
  }

  async deleteItem(farmerId: number, id: number) {
    const item = await this.inventoryRepository.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Inventory item not found');
    if (item.farmerId !== farmerId) {
      throw new ForbiddenException('You can only delete your own farm inventory');
    }
    await this.inventoryRepository.remove(item);
    return { deleted: true, id };
  }

  private toView(r: FarmInventory) {
    const totalQuantity = Number(r.totalQuantity);
    const soldQuantity = Number(r.soldQuantity);
    const remainingQuantity = Math.max(
      0,
      Math.round((totalQuantity - soldQuantity) * 100) / 100,
    );
    return {
      id: r.id,
      cropId: r.cropId,
      unitId: r.unitId,
      grade: r.grade,
      totalQuantity,
      soldQuantity,
      remainingQuantity,
      harvestDate: r.harvestDate,
      expectedSellDate: r.expectedSellDate,
      storageNote: r.storageNote,
      updatedAt: r.updatedAt.toISOString(),
      crop: {
        id: r.crop.id,
        nameEn: r.crop.nameEn,
        nameUr: r.crop.nameUr,
      },
      unit: {
        id: r.unit.id,
        unitCode: r.unit.unitCode,
        unitLabel: r.unit.unitLabel,
      },
    };
  }
}
