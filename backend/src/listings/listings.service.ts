import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { Repository } from 'typeorm';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { Offer } from '../offers/entities/offer.entity';
import {
  CreateListingDto,
  ListListingsQueryDto,
  UpdateListingDto,
  UpdateListingStatusDto,
} from './dto/listings.dto';
import { CropListing, ListingStatus } from './entities/crop-listing.entity';

export interface ListingView {
  id: number;
  farmerId: number;
  cropId: number;
  unitId: number;
  quantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  grade: string;
  expectedPrice: number;
  location: string;
  availableFrom: string | null;
  description: string | null;
  photoUrls: string[];
  viewCount: number;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
  crop: {
    id: number;
    nameEn: string;
    nameUr: string | null;
    category: string;
  };
  unit: {
    id: number;
    unitCode: string;
    unitLabel: string;
    baseUnitFactor: number;
  };
  farmer: {
    id: number;
    name: string;
    district: string | null;
    farmName: string | null;
    verificationStatus: string;
    phone: string | null;
  };
  offerCount?: number;
}

const ALLOWED_STATUS_TRANSITIONS: Record<ListingStatus, ListingStatus[]> = {
  [ListingStatus.DRAFT]: [ListingStatus.PUBLISHED, ListingStatus.CLOSED],
  [ListingStatus.PUBLISHED]: [ListingStatus.PAUSED, ListingStatus.CLOSED],
  [ListingStatus.PAUSED]: [ListingStatus.PUBLISHED, ListingStatus.CLOSED],
  [ListingStatus.CLOSED]: [],
};

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(CropListing)
    private readonly listingsRepository: Repository<CropListing>,
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(CropUnit)
    private readonly cropUnitsRepository: Repository<CropUnit>,
    @InjectRepository(Offer)
    private readonly offersRepository: Repository<Offer>,
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
  ) {}

  async searchPublished(query: ListListingsQueryDto): Promise<ListingView[]> {
    const qb = this.buildBaseQuery()
      .where('listing.status = :status', { status: ListingStatus.PUBLISHED })
      .andWhere('listing.availableQuantity > 0')
      .orderBy('listing.createdAt', 'DESC');

    if (query.cropId) {
      qb.andWhere('listing.cropId = :cropId', { cropId: query.cropId });
    }
    if (query.location?.trim()) {
      qb.andWhere('LOWER(listing.location) LIKE :loc', {
        loc: `%${query.location.trim().toLowerCase()}%`,
      });
    }
    if (query.grade?.trim()) {
      qb.andWhere('LOWER(listing.grade) = :grade', {
        grade: query.grade.trim().toLowerCase(),
      });
    }
    if (query.minQuantity !== undefined) {
      qb.andWhere('listing.availableQuantity >= :minQty', {
        minQty: query.minQuantity,
      });
    }
    if (query.maxPrice !== undefined) {
      qb.andWhere('listing.expectedPrice <= :maxPrice', {
        maxPrice: query.maxPrice,
      });
    }

    const rows = await qb.getMany();
    return rows.map((row) => this.toView(row, false));
  }

  async listFarmerListings(farmerId: number): Promise<ListingView[]> {
    const rows = await this.buildBaseQuery()
      .where('listing.farmerId = :farmerId', { farmerId })
      .orderBy('listing.createdAt', 'DESC')
      .getMany();

    if (rows.length === 0) return [];

    const listingIds = rows.map((r) => r.id);
    const countsRaw = (await this.offersRepository
      .createQueryBuilder('o')
      .select('o.listingId', 'listingId')
      .addSelect('COUNT(o.id)', 'cnt')
      .where('o.listingId IN (:...ids)', { ids: listingIds })
      .groupBy('o.listingId')
      .getRawMany()) as Array<{ listingId: string | number; cnt: string }>;

    const countMap = new Map(
      countsRaw.map((r) => [Number(r.listingId), Number(r.cnt)]),
    );

    return rows.map((row) => ({
      ...this.toView(row, true),
      offerCount: countMap.get(row.id) ?? 0,
    }));
  }

  async getById(id: number, requesterId?: number): Promise<ListingView> {
    const entity = await this.buildBaseQuery()
      .where('listing.id = :id', { id })
      .getOne();

    if (!entity) {
      throw new NotFoundException('Crop listing not found');
    }

    const isOwner = requesterId !== undefined && entity.farmerId === requesterId;
    if (entity.status === ListingStatus.DRAFT && !isOwner) {
      throw new ForbiddenException('Draft listings are private to their owner');
    }

    if (entity.status === ListingStatus.PUBLISHED && !isOwner) {
      await this.listingsRepository.increment({ id }, 'viewCount', 1);
      entity.viewCount += 1;
    }

    return this.toView(entity, isOwner);
  }

  async createListing(
    farmerId: number,
    dto: CreateListingDto,
  ): Promise<ListingView> {
    const [crop, unit] = await Promise.all([
      this.cropsRepository.findOne({ where: { id: dto.cropId, active: true } }),
      this.cropUnitsRepository.findOne({
        where: { id: dto.unitId, cropId: dto.cropId },
      }),
    ]);

    if (!crop) {
      throw new NotFoundException('Active crop not found');
    }
    if (!unit) {
      throw new BadRequestException(
        'Selected sale unit is not valid for the chosen crop',
      );
    }

    const saved = await this.listingsRepository.save(
      this.listingsRepository.create({
        farmerId,
        cropId: dto.cropId,
        unitId: dto.unitId,
        quantity: dto.quantity.toFixed(2),
        availableQuantity: dto.quantity.toFixed(2),
        grade: dto.grade.trim(),
        expectedPrice: dto.expectedPrice.toFixed(2),
        location: dto.location.trim(),
        availableFrom: dto.availableFrom
          ? dto.availableFrom.slice(0, 10)
          : null,
        description: dto.description?.trim() || null,
        photoUrls: this.sanitizePhotoUrls(dto.photoUrls),
        status: dto.status ?? ListingStatus.PUBLISHED,
      }),
    );

    const full = await this.buildBaseQuery()
      .where('listing.id = :id', { id: saved.id })
      .getOneOrFail();
    return this.toView(full, true);
  }

  async updateListing(
    farmerId: number,
    listingId: number,
    dto: UpdateListingDto,
  ): Promise<ListingView> {
    const listing = await this.buildBaseQuery()
      .where('listing.id = :id', { id: listingId })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Crop listing not found');
    }
    if (listing.farmerId !== farmerId) {
      throw new ForbiddenException('You can only edit your own listings');
    }
    if (listing.status === ListingStatus.CLOSED) {
      throw new BadRequestException('Closed listings cannot be edited');
    }

    if (dto.quantity !== undefined) {
      const reserved = Number(listing.quantity) - Number(listing.availableQuantity);
      if (dto.quantity < reserved) {
        throw new BadRequestException(
          `Quantity cannot be reduced below already reserved quantity (${reserved})`,
        );
      }
      listing.quantity = dto.quantity.toFixed(2);
      listing.availableQuantity = (dto.quantity - reserved).toFixed(2);
    }

    if (dto.grade !== undefined) {
      if (listing.status !== ListingStatus.DRAFT) {
        throw new BadRequestException(
          'Crop grade can only be edited while the listing is in draft status',
        );
      }
      listing.grade = dto.grade.trim();
    }
    if (dto.expectedPrice !== undefined) {
      listing.expectedPrice = dto.expectedPrice.toFixed(2);
    }
    if (dto.location !== undefined) {
      listing.location = dto.location.trim();
    }
    if (dto.availableFrom !== undefined) {
      listing.availableFrom = dto.availableFrom.slice(0, 10);
    }
    if (dto.description !== undefined) {
      listing.description = dto.description.trim() || null;
    }
    if (dto.photoUrls !== undefined) {
      listing.photoUrls = this.sanitizePhotoUrls(dto.photoUrls);
    }

    await this.listingsRepository.save(listing);
    const updated = await this.buildBaseQuery()
      .where('listing.id = :id', { id: listingId })
      .getOneOrFail();
    return this.toView(updated, true);
  }

  async updateStatus(
    farmerId: number,
    listingId: number,
    dto: UpdateListingStatusDto,
  ): Promise<ListingView> {
    const listing = await this.buildBaseQuery()
      .where('listing.id = :id', { id: listingId })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Crop listing not found');
    }
    if (listing.farmerId !== farmerId) {
      throw new ForbiddenException(
        'You can only change the status of your own listings',
      );
    }
    if (listing.status === dto.status) {
      return this.toView(listing, true);
    }

    const allowed = ALLOWED_STATUS_TRANSITIONS[listing.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition listing from "${listing.status}" to "${dto.status}"`,
      );
    }

    if (
      dto.status === ListingStatus.PUBLISHED &&
      Number(listing.availableQuantity) <= 0
    ) {
      throw new BadRequestException(
        'Cannot publish a listing with zero available quantity',
      );
    }

    listing.status = dto.status;
    await this.listingsRepository.save(listing);
    const updated = await this.buildBaseQuery()
      .where('listing.id = :id', { id: listingId })
      .getOneOrFail();
    return this.toView(updated, true);
  }

  async listAllAdminListings(): Promise<ListingView[]> {
    const rows = await this.buildBaseQuery()
      .orderBy('listing.createdAt', 'DESC')
      .take(100)
      .getMany();
    return rows.map((r) => this.toView(r, true));
  }

  async adminModerateStatus(
    adminId: number,
    listingId: number,
    dto: UpdateListingStatusDto,
  ): Promise<ListingView> {
    const listing = await this.buildBaseQuery()
      .where('listing.id = :id', { id: listingId })
      .getOne();
    if (!listing) {
      throw new NotFoundException('Crop listing not found');
    }

    const previousStatus = listing.status;
    listing.status = dto.status;
    await this.listingsRepository.save(listing);

    await this.auditLogsRepository.save(
      this.auditLogsRepository.create({
        actorId: adminId,
        action: 'LISTING_MODERATED',
        entityType: 'crop_listing',
        entityId: listing.id,
        metadata: { previousStatus, newStatus: dto.status },
      }),
    );

    const updated = await this.buildBaseQuery()
      .where('listing.id = :id', { id: listingId })
      .getOneOrFail();
    return this.toView(updated, true);
  }

  saveUploadedPhoto(dataUrl: string): { url: string } {
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl.trim(),
    );
    if (!match) {
      throw new BadRequestException(
        'Only JPEG, PNG, or WebP images are supported',
      );
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
      throw new BadRequestException('Image must be smaller than 3 MB');
    }

    const uploadDir = join(process.cwd(), 'uploads', 'listings');
    mkdirSync(uploadDir, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    writeFileSync(join(uploadDir, filename), buffer);

    return { url: `/uploads/listings/${filename}` };
  }

  private sanitizePhotoUrls(urls?: string[]): string[] | null {
    if (!urls || urls.length === 0) return null;
    const safe = urls
      .map((u) => u.trim())
      .filter((u) => u.startsWith('/uploads/listings/') && !u.includes('..'))
      .slice(0, 3);
    return safe.length > 0 ? safe : null;
  }

  private buildBaseQuery() {
    return this.listingsRepository
      .createQueryBuilder('listing')
      .innerJoinAndSelect('listing.crop', 'crop')
      .innerJoinAndSelect('listing.unit', 'unit')
      .innerJoinAndSelect('listing.farmer', 'farmer')
      .leftJoinAndSelect('farmer.farmerProfile', 'farmerProfile');
  }

  private toView(entity: CropListing, includePrivateOwnerInfo: boolean): ListingView {
    const qty = Number(entity.quantity);
    const avail = Number(entity.availableQuantity);
    const showPhone =
      includePrivateOwnerInfo ||
      Boolean(entity.farmer.farmerProfile?.showPhonePublicly);

    return {
      id: entity.id,
      farmerId: entity.farmerId,
      cropId: entity.cropId,
      unitId: entity.unitId,
      quantity: qty,
      availableQuantity: avail,
      reservedQuantity: Math.round((qty - avail) * 100) / 100,
      grade: entity.grade,
      expectedPrice: Number(entity.expectedPrice),
      location: entity.location,
      availableFrom: entity.availableFrom,
      description: entity.description,
      photoUrls: Array.isArray(entity.photoUrls) ? entity.photoUrls : [],
      viewCount: entity.viewCount,
      status: entity.status,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
      crop: {
        id: entity.crop.id,
        nameEn: entity.crop.nameEn,
        nameUr: entity.crop.nameUr,
        category: entity.crop.category,
      },
      unit: {
        id: entity.unit.id,
        unitCode: entity.unit.unitCode,
        unitLabel: entity.unit.unitLabel,
        baseUnitFactor: Number(entity.unit.baseUnitFactor),
      },
      farmer: {
        id: entity.farmer.id,
        name: entity.farmer.name,
        district: entity.farmer.farmerProfile?.district ?? null,
        farmName: entity.farmer.farmerProfile?.farmName ?? null,
        verificationStatus: entity.farmer.verificationStatus,
        phone: showPhone ? entity.farmer.phone : null,
      },
    };
  }
}
