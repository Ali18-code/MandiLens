import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import {
  MarketPrice,
  PriceObservationStatus,
} from '../market-prices/entities/market-price.entity';
import { MarketPricesService } from '../market-prices/market-prices.service';
import { CompareMarketsDto, EstimateCostsDto } from './dto/profit-engine.dto';
import { TransportEstimate } from './entities/transport-estimate.entity';
import {
  calculateCandidateOption,
  haversineRoadEstimateKm,
  rankAndExplainOptions,
  roundCurrency,
  type RankedMarketResult,
} from './profit-calculator';

export interface ExcludedMandiInfo {
  mandiId: number;
  mandiName: string;
  city: string;
  reason: string;
}

export interface CompareMarketsResponse {
  currency: 'PKR';
  crop: {
    id: number;
    nameEn: string;
    nameUr: string | null;
  };
  unit: {
    unitCode: string;
    unitLabel: string;
    baseUnitFactorKg: number;
  };
  quantity: number;
  totalWeightKg: number;
  origin: {
    district: string;
  };
  assumptions: {
    commissionPercent: number;
    loadingUnloadingCost: number;
    packagingCost: number;
    additionalCosts: number;
    transportRatePerKm: number;
    maxAgeDays: number | null;
    includeUnverified: boolean;
    disclaimer: string;
  };
  warnings: string[];
  results: RankedMarketResult[];
  excludedMandis: ExcludedMandiInfo[];
  statusMessage: string;
}

@Injectable()
export class ProfitEngineService {
  private static readonly DEFAULT_COMMISSION_PERCENT = 2;
  private static readonly DEFAULT_TRANSPORT_RATE_PER_KM = 45;
  private static readonly LOCAL_SAME_CITY_TRANSPORT_PKR = 1500;
  private static readonly DISCLAIMER =
    'Estimated net proceeds only — not a guaranteed selling price or financial promise. Actual mandi auction rates, commissions, and transport charges can change before sale.';

  constructor(
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(CropUnit)
    private readonly cropUnitsRepository: Repository<CropUnit>,
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
    @InjectRepository(MarketPrice)
    private readonly marketPricesRepository: Repository<MarketPrice>,
    @InjectRepository(TransportEstimate)
    private readonly transportEstimatesRepository: Repository<TransportEstimate>,
  ) {}

  async getSupportedUnits(cropId?: number) {
    const qb = this.cropUnitsRepository
      .createQueryBuilder('unit')
      .innerJoinAndSelect('unit.crop', 'crop')
      .where('crop.active = :active', { active: true })
      .orderBy('crop.nameEn', 'ASC')
      .addOrderBy('unit.baseUnitFactor', 'ASC');

    if (cropId) {
      qb.andWhere('unit.cropId = :cropId', { cropId });
    }

    const units = await qb.getMany();
    return {
      baseUnit: 'kg',
      defaultMaundKg: 40,
      units: units.map((u) => ({
        id: u.id,
        cropId: u.cropId,
        cropNameEn: u.crop.nameEn,
        cropNameUr: u.crop.nameUr,
        unitCode: u.unitCode,
        unitLabel: u.unitLabel,
        baseUnitFactorKg: Number(u.baseUnitFactor),
      })),
    };
  }

  estimateCosts(dto: EstimateCostsDto) {
    const grossValue = roundCurrency(dto.quantity * dto.pricePerUnit);
    const commissionPercent =
      dto.commissionPercent ?? ProfitEngineService.DEFAULT_COMMISSION_PERCENT;
    const transportRatePerKm =
      dto.transportRatePerKm ??
      ProfitEngineService.DEFAULT_TRANSPORT_RATE_PER_KM;

    let transportCost: number | null = null;
    let transportCostSource = 'Unknown — enter transport cost or distance';

    if (dto.transportCost !== undefined) {
      transportCost = roundCurrency(dto.transportCost);
      transportCostSource = 'User-entered transport cost';
    } else if (dto.distanceKm !== undefined) {
      transportCost = roundCurrency(dto.distanceKm * transportRatePerKm);
      transportCostSource = `${dto.distanceKm} km × PKR ${transportRatePerKm}/km`;
    }

    const commissionCost = roundCurrency(
      grossValue * (commissionPercent / 100),
    );
    const loadingUnloadingCost = roundCurrency(dto.loadingUnloadingCost ?? 0);
    const packagingCost = roundCurrency(dto.packagingCost ?? 0);
    const otherCosts = roundCurrency(dto.additionalCosts ?? 0);

    const totalSellingCosts = roundCurrency(
      (transportCost ?? 0) +
        commissionCost +
        loadingUnloadingCost +
        packagingCost +
        otherCosts,
    );

    const estimatedNetProceeds = roundCurrency(grossValue - totalSellingCosts);

    return {
      currency: 'PKR',
      grossValue,
      transportCost,
      transportCostKnown: transportCost !== null,
      transportCostSource,
      commissionPercent,
      commissionCost,
      loadingUnloadingCost,
      packagingCost,
      otherCosts,
      totalSellingCosts,
      estimatedNetProceeds,
      disclaimer: ProfitEngineService.DISCLAIMER,
    };
  }

  async compareMarkets(
    dto: CompareMarketsDto,
  ): Promise<CompareMarketsResponse> {
    const crop = await this.cropsRepository.findOne({
      where: { id: dto.cropId, active: true },
      relations: ['units'],
    });
    if (!crop) {
      throw new NotFoundException('Active crop not found');
    }

    const normalizedUnitCode = dto.unitCode.trim().toLowerCase();
    const targetUnit = crop.units.find(
      (u) => u.unitCode.toLowerCase() === normalizedUnitCode,
    );
    if (!targetUnit) {
      throw new BadRequestException(
        `Unit "${dto.unitCode}" is not configured for ${crop.nameEn}`,
      );
    }

    const targetUnitBaseKg =
      normalizedUnitCode === 'maund' && dto.maundKgOverride
        ? dto.maundKgOverride
        : Number(targetUnit.baseUnitFactor);

    const targetUnitLabel =
      normalizedUnitCode === 'maund' && dto.maundKgOverride
        ? `Maund (${dto.maundKgOverride} kg custom)`
        : targetUnit.unitLabel;

    // Candidate active mandis
    const allActiveMandis = await this.mandisRepository.find({
      where: { active: true },
      order: { city: 'ASC', name: 'ASC' },
    });

    const candidateMandis =
      dto.mandiIds && dto.mandiIds.length > 0
        ? allActiveMandis.filter((m) => dto.mandiIds?.includes(m.id))
        : allActiveMandis;

    if (candidateMandis.length === 0) {
      throw new BadRequestException('No active candidate mandis found');
    }

    // Retrieve all non-rejected observations for this crop (filtered by status/grade)
    const allowedStatuses = dto.includeUnverified
      ? [
          PriceObservationStatus.VERIFIED,
          PriceObservationStatus.PENDING,
          PriceObservationStatus.FLAGGED,
        ]
      : [PriceObservationStatus.VERIFIED];

    const priceQb = this.marketPricesRepository
      .createQueryBuilder('mp')
      .innerJoinAndSelect('mp.unit', 'unit')
      .innerJoinAndSelect('mp.mandi', 'mandi')
      .where('mp.cropId = :cropId', { cropId: crop.id })
      .andWhere('mp.status IN (:...statuses)', { statuses: allowedStatuses })
      .orderBy('mp.observedAt', 'DESC')
      .addOrderBy('mp.createdAt', 'DESC');

    if (dto.grade?.trim()) {
      priceQb.andWhere('LOWER(mp.grade) = :grade', {
        grade: dto.grade.trim().toLowerCase(),
      });
    }

    const observations = await priceQb.getMany();

    // Keep latest eligible observation per mandi
    const latestByMandi = new Map<number, MarketPrice>();
    for (const obs of observations) {
      if (!latestByMandi.has(obs.mandiId)) {
        latestByMandi.set(obs.mandiId, obs);
      }
    }

    // Load stored transport estimates matching origin district
    const originDistrict = dto.origin.district.trim();
    const storedEstimates = await this.transportEstimatesRepository
      .createQueryBuilder('te')
      .where('LOWER(te.originLabel) = :origin', {
        origin: originDistrict.toLowerCase(),
      })
      .getMany();
    const estimateByMandi = new Map(
      storedEstimates.map((e) => [e.mandiId, e]),
    );

    // Resolve origin coordinates (from explicit input or known mandi city coordinates)
    let originLat = dto.origin.latitude ?? null;
    let originLng = dto.origin.longitude ?? null;
    if (originLat === null || originLng === null) {
      const originCityMandi = allActiveMandis.find(
        (m) =>
          (m.city.toLowerCase() === originDistrict.toLowerCase() ||
            m.district.toLowerCase() === originDistrict.toLowerCase()) &&
          m.latitude !== null &&
          m.longitude !== null,
      );
      if (originCityMandi) {
        originLat = Number(originCityMandi.latitude);
        originLng = Number(originCityMandi.longitude);
      }
    }

    const overrideByMandi = new Map(
      (dto.mandiCostOverrides ?? []).map((o) => [o.mandiId, o]),
    );

    const commissionPercent =
      dto.commissionPercent ?? ProfitEngineService.DEFAULT_COMMISSION_PERCENT;
    const loadingUnloadingCost = dto.loadingUnloadingCost ?? 0;
    const packagingCost = dto.packagingCost ?? 0;
    const additionalCosts = dto.additionalCosts ?? 0;
    const transportRatePerKm =
      dto.transportRatePerKm ??
      ProfitEngineService.DEFAULT_TRANSPORT_RATE_PER_KM;
    const maxAgeDays = dto.maxAgeDays ?? null;

    const eligibleCalculations: Array<
      Omit<RankedMarketResult, 'rank' | 'explanation' | 'suitability'>
    > = [];
    const excludedMandis: ExcludedMandiInfo[] = [];

    for (const mandi of candidateMandis) {
      const obs = latestByMandi.get(mandi.id);
      if (!obs) {
        excludedMandis.push({
          mandiId: mandi.id,
          mandiName: mandi.name,
          city: mandi.city,
          reason: dto.grade?.trim()
            ? `No eligible price observation for ${crop.nameEn} (Grade ${dto.grade.trim()}).`
            : `No eligible price observation for ${crop.nameEn}.`,
        });
        continue;
      }

      const { ageDays, isStale } = MarketPricesService.classifyFreshness(
        obs.observedAt,
      );
      if (maxAgeDays !== null && ageDays > maxAgeDays) {
        excludedMandis.push({
          mandiId: mandi.id,
          mandiName: mandi.name,
          city: mandi.city,
          reason: `Insufficient recent data: latest observation is ${ageDays} days old (policy max: ${maxAgeDays} days).`,
        });
        continue;
      }

      // Determine transport cost transparently (never silently zero!)
      const override = overrideByMandi.get(mandi.id);
      const stored = estimateByMandi.get(mandi.id);

      let distanceKm: number | null = null;
      let transportCost: number | null = null;
      let transportCostSource = 'Unknown — enter custom transport cost';

      if (override?.transportCost !== undefined) {
        transportCost = override.transportCost;
        distanceKm =
          override.distanceKm ?? (stored ? Number(stored.distanceKm) : null);
        transportCostSource = 'User-entered transport cost';
      } else if (override?.distanceKm !== undefined) {
        distanceKm = override.distanceKm;
        transportCost = roundCurrency(distanceKm * transportRatePerKm);
        transportCostSource = `User distance (${distanceKm} km × PKR ${transportRatePerKm}/km)`;
      } else if (stored) {
        distanceKm = Number(stored.distanceKm);
        transportCost =
          dto.transportRatePerKm !== undefined
            ? roundCurrency(
                Math.max(
                  ProfitEngineService.LOCAL_SAME_CITY_TRANSPORT_PKR,
                  distanceKm * transportRatePerKm,
                ),
              )
            : Number(stored.estimatedCost);
        transportCostSource =
          dto.transportRatePerKm !== undefined
            ? `Stored route (~${distanceKm} km × PKR ${transportRatePerKm}/km)`
            : `Stored route estimate (~${distanceKm} km)`;
      } else if (
        originLat !== null &&
        originLng !== null &&
        mandi.latitude !== null &&
        mandi.longitude !== null
      ) {
        const estKm = haversineRoadEstimateKm(
          originLat,
          originLng,
          Number(mandi.latitude),
          Number(mandi.longitude),
        );
        distanceKm = estKm;
        if (
          estKm < 15 ||
          mandi.city.toLowerCase() === originDistrict.toLowerCase()
        ) {
          transportCost = ProfitEngineService.LOCAL_SAME_CITY_TRANSPORT_PKR;
          transportCostSource = `Estimated local haul (~${Math.max(estKm, 5).toFixed(0)} km — editable)`;
        } else {
          transportCost = roundCurrency(estKm * transportRatePerKm);
          transportCostSource = `Estimated road distance (~${estKm} km × PKR ${transportRatePerKm}/km — editable)`;
        }
      }

      const calc = calculateCandidateOption({
        mandiId: mandi.id,
        mandiName: mandi.name,
        city: mandi.city,
        district: mandi.district,
        grade: obs.grade,
        observedPrice: Number(obs.price),
        observedUnitCode: obs.unit.unitCode,
        observedUnitLabel: obs.unit.unitLabel,
        observedUnitBaseKg: Number(obs.unit.baseUnitFactor),
        targetUnitCode: targetUnit.unitCode,
        targetUnitLabel,
        targetUnitBaseKg,
        quantity: dto.quantity,
        observedAt: obs.observedAt,
        ageDays,
        isStale,
        source: obs.source,
        verificationStatus: obs.status,
        distanceKm,
        transportCost,
        transportCostSource,
        commissionPercent,
        loadingUnloadingCost,
        packagingCost,
        otherCosts: additionalCosts,
      });

      eligibleCalculations.push(calc);
    }

    const rankedResults = rankAndExplainOptions(eligibleCalculations);

    const globalWarnings: string[] = [];
    const distinctGrades = new Set(rankedResults.map((r) => r.grade));
    if (distinctGrades.size > 1) {
      globalWarnings.push(
        `Results include different crop grades (${[...distinctGrades].join(', ')}). Select a specific grade to compare strictly identical quality.`,
      );
    }
    if (rankedResults.some((r) => !r.transportCostKnown)) {
      globalWarnings.push(
        'One or more markets have unknown transport costs. Enter custom transport costs for those routes before making a selling decision.',
      );
    }
    if (rankedResults.some((r) => r.isStale)) {
      globalWarnings.push(
        'Some observations are older than 7 days (e.g., official monthly UN WFP releases). Check observation dates and enter latest local rates when available.',
      );
    }

    const statusMessage =
      rankedResults.length === 0
        ? 'Insufficient recent data: no eligible market prices matched your crop, grade, and freshness policy.'
        : `Ranked ${rankedResults.length} eligible market option${rankedResults.length === 1 ? '' : 's'} by highest estimated net proceeds.`;

    return {
      currency: 'PKR',
      crop: {
        id: crop.id,
        nameEn: crop.nameEn,
        nameUr: crop.nameUr,
      },
      unit: {
        unitCode: targetUnit.unitCode,
        unitLabel: targetUnitLabel,
        baseUnitFactorKg: targetUnitBaseKg,
      },
      quantity: dto.quantity,
      totalWeightKg: roundCurrency(dto.quantity * targetUnitBaseKg),
      origin: {
        district: originDistrict,
      },
      assumptions: {
        commissionPercent,
        loadingUnloadingCost: roundCurrency(loadingUnloadingCost),
        packagingCost: roundCurrency(packagingCost),
        additionalCosts: roundCurrency(additionalCosts),
        transportRatePerKm,
        maxAgeDays,
        includeUnverified: Boolean(dto.includeUnverified),
        disclaimer: ProfitEngineService.DISCLAIMER,
      },
      warnings: globalWarnings,
      results: rankedResults,
      excludedMandis,
      statusMessage,
    };
  }
}
