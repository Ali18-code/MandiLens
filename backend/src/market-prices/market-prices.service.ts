import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { PriceAlertsService } from '../price-alerts/price-alerts.service';
import {
  CreateMarketPriceDto,
  ListMarketPricesQueryDto,
  PriceHistoryQueryDto,
  ReviewMarketPriceDto,
} from './dto/market-prices.dto';
import { AuditLog } from './entities/audit-log.entity';
import {
  MarketPrice,
  PriceObservationStatus,
} from './entities/market-price.entity';

export type FreshnessLabel = 'fresh' | 'aging' | 'stale';

export interface MarketPriceView {
  id: number;
  cropId: number;
  mandiId: number;
  unitId: number;
  grade: string;
  price: number;
  normalizedPricePerKg: number;
  observedAt: string;
  createdAt: string;
  source: string;
  status: PriceObservationStatus;
  isSampleData: boolean;
  ageDays: number;
  isStale: boolean;
  freshnessLabel: FreshnessLabel;
  reviewNote: string | null;
  reviewedAt: string | null;
  crop: {
    id: number;
    nameEn: string;
    nameUr: string | null;
    category: string;
  };
  mandi: {
    id: number;
    name: string;
    city: string;
    district: string;
  };
  unit: {
    id: number;
    unitCode: string;
    unitLabel: string;
    baseUnitFactor: number;
  };
  enteredBy: {
    id: number;
    name: string;
    role: string;
  };
  reviewedBy: {
    id: number;
    name: string;
    role: string;
  } | null;
}

@Injectable()
export class MarketPricesService {
  static readonly STALE_THRESHOLD_DAYS = 7;
  static readonly AGING_THRESHOLD_DAYS = 2;
  private static readonly ANOMALY_DEVIATION_RATIO = 0.4;

  constructor(
    @InjectRepository(MarketPrice)
    private readonly marketPricesRepository: Repository<MarketPrice>,
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(CropUnit)
    private readonly cropUnitsRepository: Repository<CropUnit>,
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
    private readonly dataSource: DataSource,
    private readonly priceAlertsService: PriceAlertsService,
  ) {}

  async createObservation(
    actorId: number,
    dto: CreateMarketPriceDto,
  ): Promise<MarketPriceView> {
    const [crop, mandi, unit] = await Promise.all([
      this.cropsRepository.findOne({ where: { id: dto.cropId, active: true } }),
      this.mandisRepository.findOne({
        where: { id: dto.mandiId, active: true },
      }),
      this.cropUnitsRepository.findOne({
        where: { id: dto.unitId, cropId: dto.cropId },
      }),
    ]);

    if (!crop) {
      throw new NotFoundException('Active crop not found');
    }
    if (!mandi) {
      throw new NotFoundException('Active mandi not found');
    }
    if (!unit) {
      throw new BadRequestException(
        'Selected sale unit is not valid for the chosen crop',
      );
    }

    const observedAt = new Date(dto.observedAt);
    if (Number.isNaN(observedAt.getTime())) {
      throw new BadRequestException('Invalid observation timestamp');
    }
    const maxAllowedFuture = Date.now() + 5 * 60 * 1000;
    if (observedAt.getTime() > maxAllowedFuture) {
      throw new BadRequestException(
        'Observation date/time cannot be in the future',
      );
    }

    const factor = Number(unit.baseUnitFactor);
    const normalizedPricePerKg = dto.price / factor;
    const normalizedGrade = dto.grade.trim();
    const trimmedSource = dto.source.trim();

    // Check against latest verified observation for unusual price swings (>40%)
    const latestVerified = await this.marketPricesRepository.findOne({
      where: {
        cropId: dto.cropId,
        mandiId: dto.mandiId,
        grade: normalizedGrade,
        status: PriceObservationStatus.VERIFIED,
      },
      order: { observedAt: 'DESC' },
    });

    let initialStatus = PriceObservationStatus.PENDING;
    let anomalyNote: string | null = null;

    if (latestVerified) {
      const previousPerKg = Number(latestVerified.normalizedPricePerKg);
      if (previousPerKg > 0) {
        const ratio = Math.abs(normalizedPricePerKg - previousPerKg) / previousPerKg;
        if (ratio > MarketPricesService.ANOMALY_DEVIATION_RATIO) {
          initialStatus = PriceObservationStatus.FLAGGED;
          anomalyNote = `Auto-flagged for review: ${(ratio * 100).toFixed(0)}% change vs previous verified PKR ${previousPerKg.toFixed(2)}/kg`;
        }
      }
    }

    const savedId = await this.dataSource.transaction(async (manager) => {
      const record = manager.create(MarketPrice, {
        cropId: dto.cropId,
        mandiId: dto.mandiId,
        unitId: dto.unitId,
        grade: normalizedGrade,
        price: dto.price.toFixed(2),
        normalizedPricePerKg: normalizedPricePerKg.toFixed(4),
        observedAt,
        source: trimmedSource,
        status: initialStatus,
        enteredById: actorId,
        reviewNote: anomalyNote,
        isSampleData: false,
      });
      const saved = await manager.save(MarketPrice, record);

      const log = manager.create(AuditLog, {
        actorId,
        action: 'PRICE_OBSERVATION_CREATED',
        entityType: 'market_price',
        entityId: saved.id,
        metadata: {
          cropId: dto.cropId,
          mandiId: dto.mandiId,
          unitId: dto.unitId,
          grade: normalizedGrade,
          price: dto.price,
          status: initialStatus,
          anomalyNote,
        },
      });
      await manager.save(AuditLog, log);

      return saved.id;
    });

    const full = await this.findEntityById(savedId);
    return this.toView(full);
  }

  async reviewObservation(
    adminId: number,
    id: number,
    dto: ReviewMarketPriceDto,
  ): Promise<MarketPriceView> {
    const existing = await this.findEntityById(id);

    const trimmedNote = dto.reviewNote?.trim() || null;
    if (
      (dto.status === PriceObservationStatus.REJECTED ||
        dto.status === PriceObservationStatus.FLAGGED) &&
      !trimmedNote
    ) {
      throw new BadRequestException(
        'A review reason is required when rejecting or flagging a price observation',
      );
    }

    const previousStatus = existing.status;

    await this.dataSource.transaction(async (manager) => {
      existing.status = dto.status;
      existing.reviewedById = adminId;
      existing.reviewedAt = new Date();
      existing.reviewNote = trimmedNote;
      await manager.save(MarketPrice, existing);

      const log = manager.create(AuditLog, {
        actorId: adminId,
        action: 'PRICE_OBSERVATION_REVIEWED',
        entityType: 'market_price',
        entityId: existing.id,
        metadata: {
          previousStatus,
          newStatus: dto.status,
          reviewNote: trimmedNote,
        },
      });
      await manager.save(AuditLog, log);

      if (existing.enteredById !== adminId) {
        await manager.save(
          Notification,
          manager.create(Notification, {
            userId: existing.enteredById,
            type: 'price_reviewed',
            title: `Price observation #${existing.id} ${dto.status}`,
            message: trimmedNote
              ? `Your ${existing.crop.nameEn} price observation was marked ${dto.status}: ${trimmedNote}`
              : `Your ${existing.crop.nameEn} price observation was marked ${dto.status}.`,
          }),
        );
      }
    });

    const updated = await this.findEntityById(id);
    if (dto.status === PriceObservationStatus.VERIFIED) {
      await this.priceAlertsService
        .evaluateAlertsForVerifiedPrice({
          cropId: updated.cropId,
          cropNameEn: updated.crop.nameEn,
          mandiId: updated.mandiId,
          mandiName: updated.mandi.name,
          mandiCity: updated.mandi.city,
          normalizedPricePerKg: Number(updated.normalizedPricePerKg),
        })
        .catch(() => {
          // non-blocking notification dispatch
        });
    }
    return this.toView(updated);
  }

  async searchPublicPrices(
    query: ListMarketPricesQueryDto,
  ): Promise<MarketPriceView[]> {
    const qb = this.buildBaseQuery();

    if (query.status) {
      // Never expose rejected observations in public search
      if (query.status === PriceObservationStatus.REJECTED) {
        return [];
      }
      qb.andWhere('mp.status = :status', { status: query.status });
    } else {
      qb.andWhere('mp.status IN (:...statuses)', {
        statuses: [
          PriceObservationStatus.VERIFIED,
          PriceObservationStatus.PENDING,
          PriceObservationStatus.FLAGGED,
        ],
      });
    }

    this.applyFilters(qb, query);
    qb.orderBy('mp.observedAt', 'DESC').addOrderBy('mp.createdAt', 'DESC');

    const rows = await qb.getMany();
    let views = rows.map((row) => this.toView(row));

    if (query.latestOnly) {
      const seen = new Set<string>();
      const latest: MarketPriceView[] = [];
      for (const item of views) {
        const key = `${item.cropId}:${item.mandiId}:${item.grade.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          latest.push(item);
        }
      }
      views = latest;
    }

    if (query.limit) {
      const safeLimit = Math.min(200, Math.max(1, query.limit));
      const safePage = Math.max(1, query.page ?? 1);
      const start = (safePage - 1) * safeLimit;
      return views.slice(start, start + safeLimit);
    }

    return views;
  }

  async listReporterObservations(
    reporterId: number,
  ): Promise<MarketPriceView[]> {
    const rows = await this.buildBaseQuery()
      .where('mp.enteredById = :reporterId', { reporterId })
      .orderBy('mp.createdAt', 'DESC')
      .getMany();
    return rows.map((row) => this.toView(row));
  }

  async listAdminObservations(
    query: ListMarketPricesQueryDto,
  ): Promise<MarketPriceView[]> {
    const qb = this.buildBaseQuery();
    if (query.status) {
      qb.andWhere('mp.status = :status', { status: query.status });
    }
    this.applyFilters(qb, query);
    qb.orderBy('mp.createdAt', 'DESC');
    const rows = await qb.getMany();
    const views = rows.map((row) => this.toView(row));
    if (query.limit) {
      const safeLimit = Math.min(200, Math.max(1, query.limit));
      const safePage = Math.max(1, query.page ?? 1);
      const start = (safePage - 1) * safeLimit;
      return views.slice(start, start + safeLimit);
    }
    return views;
  }

  async getHistory(query: PriceHistoryQueryDto): Promise<MarketPriceView[]> {
    const qb = this.buildBaseQuery();
    qb.andWhere('mp.cropId = :cropId', { cropId: query.cropId });

    if (query.mandiId) {
      qb.andWhere('mp.mandiId = :mandiId', { mandiId: query.mandiId });
    }
    if (query.grade?.trim()) {
      qb.andWhere('LOWER(mp.grade) = :grade', {
        grade: query.grade.trim().toLowerCase(),
      });
    }
    if (!query.includeUnverified) {
      qb.andWhere('mp.status = :verified', {
        verified: PriceObservationStatus.VERIFIED,
      });
    } else {
      qb.andWhere('mp.status != :rejected', {
        rejected: PriceObservationStatus.REJECTED,
      });
    }
    if (query.fromDate) {
      qb.andWhere('mp.observedAt >= :fromDate', {
        fromDate: new Date(query.fromDate),
      });
    }
    if (query.toDate) {
      qb.andWhere('mp.observedAt <= :toDate', {
        toDate: new Date(query.toDate),
      });
    }

    qb.orderBy('mp.observedAt', 'ASC');
    const rows = await qb.getMany();
    return rows.map((row) => this.toView(row));
  }

  private buildBaseQuery() {
    return this.marketPricesRepository
      .createQueryBuilder('mp')
      .innerJoinAndSelect('mp.crop', 'crop')
      .innerJoinAndSelect('mp.mandi', 'mandi')
      .innerJoinAndSelect('mp.unit', 'unit')
      .innerJoinAndSelect('mp.enteredBy', 'enteredBy')
      .leftJoinAndSelect('mp.reviewedBy', 'reviewedBy');
  }

  private applyFilters(
    qb: ReturnType<MarketPricesService['buildBaseQuery']>,
    query: ListMarketPricesQueryDto,
  ): void {
    if (query.cropId) {
      qb.andWhere('mp.cropId = :cropId', { cropId: query.cropId });
    }
    if (query.mandiId) {
      qb.andWhere('mp.mandiId = :mandiId', { mandiId: query.mandiId });
    }
    if (query.unitId) {
      qb.andWhere('mp.unitId = :unitId', { unitId: query.unitId });
    }
    if (query.grade?.trim()) {
      qb.andWhere('LOWER(mp.grade) = :grade', {
        grade: query.grade.trim().toLowerCase(),
      });
    }
    if (query.fromDate) {
      qb.andWhere('mp.observedAt >= :fromDate', {
        fromDate: new Date(query.fromDate),
      });
    }
    if (query.toDate) {
      qb.andWhere('mp.observedAt <= :toDate', {
        toDate: new Date(query.toDate),
      });
    }
  }

  private async findEntityById(id: number): Promise<MarketPrice> {
    const row = await this.buildBaseQuery()
      .where('mp.id = :id', { id })
      .getOne();
    if (!row) {
      throw new NotFoundException('Price observation not found');
    }
    return row;
  }

  static classifyFreshness(observedAt: Date): {
    ageDays: number;
    isStale: boolean;
    freshnessLabel: FreshnessLabel;
  } {
    const diffMs = Math.max(0, Date.now() - observedAt.getTime());
    const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const isStale = ageDays > MarketPricesService.STALE_THRESHOLD_DAYS;
    const freshnessLabel: FreshnessLabel = isStale
      ? 'stale'
      : ageDays > MarketPricesService.AGING_THRESHOLD_DAYS
        ? 'aging'
        : 'fresh';
    return { ageDays, isStale, freshnessLabel };
  }

  private toView(entity: MarketPrice): MarketPriceView {
    const { ageDays, isStale, freshnessLabel } =
      MarketPricesService.classifyFreshness(entity.observedAt);

    return {
      id: entity.id,
      cropId: entity.cropId,
      mandiId: entity.mandiId,
      unitId: entity.unitId,
      grade: entity.grade,
      price: Number(entity.price),
      normalizedPricePerKg: Number(entity.normalizedPricePerKg),
      observedAt: entity.observedAt.toISOString(),
      createdAt: entity.createdAt.toISOString(),
      source: entity.source,
      status: entity.status,
      isSampleData: entity.isSampleData,
      ageDays,
      isStale,
      freshnessLabel,
      reviewNote: entity.reviewNote,
      reviewedAt: entity.reviewedAt ? entity.reviewedAt.toISOString() : null,
      crop: {
        id: entity.crop.id,
        nameEn: entity.crop.nameEn,
        nameUr: entity.crop.nameUr,
        category: entity.crop.category,
      },
      mandi: {
        id: entity.mandi.id,
        name: entity.mandi.name,
        city: entity.mandi.city,
        district: entity.mandi.district,
      },
      unit: {
        id: entity.unit.id,
        unitCode: entity.unit.unitCode,
        unitLabel: entity.unit.unitLabel,
        baseUnitFactor: Number(entity.unit.baseUnitFactor),
      },
      enteredBy: {
        id: entity.enteredBy.id,
        name: entity.enteredBy.name,
        role: entity.enteredBy.role,
      },
      reviewedBy: entity.reviewedBy
        ? {
            id: entity.reviewedBy.id,
            name: entity.reviewedBy.name,
            role: entity.reviewedBy.role,
          }
        : null,
    };
  }
}
