import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole, UserStatus } from '../common/enums/user.enums';
import { Crop } from '../crops/entities/crop.entity';
import { FarmInventory } from '../inventory/entities/farm-inventory.entity';
import {
  CropListing,
  ListingStatus,
} from '../listings/entities/crop-listing.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import {
  MarketPrice,
  PriceObservationStatus,
} from '../market-prices/entities/market-price.entity';
import { MarketPricesService } from '../market-prices/market-prices.service';
import { Offer, OfferStatus } from '../offers/entities/offer.entity';
import { DisputeReport } from '../trust/entities/dispute-report.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
    @InjectRepository(MarketPrice)
    private readonly marketPricesRepository: Repository<MarketPrice>,
    @InjectRepository(CropListing)
    private readonly listingsRepository: Repository<CropListing>,
    @InjectRepository(Offer)
    private readonly offersRepository: Repository<Offer>,
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
    @InjectRepository(FarmInventory)
    private readonly inventoryRepository: Repository<FarmInventory>,
    @InjectRepository(DisputeReport)
    private readonly disputesRepository: Repository<DisputeReport>,
  ) {}

  async getAdminOverview() {
    const staleCutoff = new Date(
      Date.now() -
        MarketPricesService.STALE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000,
    );

    const [
      totalUsers,
      activeFarmers,
      activeBuyers,
      activeCrops,
      activeMandis,
      activeListings,
      totalOffers,
      completedOffers,
      openDisputes,
      pendingPrices,
      flaggedPrices,
      verifiedPrices,
      staleVerifiedPrices,
      recentAuditLogs,
      allListings,
      allOffers,
      allVerifiedPrices,
    ] = await Promise.all([
      this.usersRepository.count(),
      this.usersRepository.count({
        where: { role: UserRole.FARMER, status: UserStatus.ACTIVE },
      }),
      this.usersRepository.count({
        where: { role: UserRole.BUYER, status: UserStatus.ACTIVE },
      }),
      this.cropsRepository.count({ where: { active: true } }),
      this.mandisRepository.count({ where: { active: true } }),
      this.listingsRepository.count({
        where: { status: ListingStatus.PUBLISHED },
      }),
      this.offersRepository.count(),
      this.offersRepository.count({ where: { status: OfferStatus.COMPLETED } }),
      this.disputesRepository
        .createQueryBuilder('d')
        .where('d.status IN (:...s)', { s: ['open', 'investigating'] })
        .getCount(),
      this.marketPricesRepository.count({
        where: { status: PriceObservationStatus.PENDING },
      }),
      this.marketPricesRepository.count({
        where: { status: PriceObservationStatus.FLAGGED },
      }),
      this.marketPricesRepository.count({
        where: { status: PriceObservationStatus.VERIFIED },
      }),
      this.marketPricesRepository
        .createQueryBuilder('mp')
        .where('mp.status = :status', {
          status: PriceObservationStatus.VERIFIED,
        })
        .andWhere('mp.observedAt < :cutoff', { cutoff: staleCutoff })
        .getCount(),
      this.auditLogsRepository
        .createQueryBuilder('log')
        .leftJoinAndSelect('log.actor', 'actor')
        .orderBy('log.createdAt', 'DESC')
        .take(20)
        .getMany(),
      this.listingsRepository.find({ relations: ['crop'] }),
      this.offersRepository.find({ relations: ['events'] }),
      this.marketPricesRepository.find({
        where: { status: PriceObservationStatus.VERIFIED },
        relations: ['mandi'],
      }),
    ]);

    // Most listed crops
    const cropCountMap = new Map<string, number>();
    for (const l of allListings) {
      const key = l.crop?.nameEn ?? `Crop #${l.cropId}`;
      cropCountMap.set(key, (cropCountMap.get(key) ?? 0) + 1);
    }
    const mostListedCrops = [...cropCountMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cropName, count]) => ({ cropName, count }));

    // Most active mandis by verified observations
    const mandiCountMap = new Map<string, number>();
    for (const mp of allVerifiedPrices) {
      const key = mp.mandi ? `${mp.mandi.name} (${mp.mandi.city})` : `Mandi #${mp.mandiId}`;
      mandiCountMap.set(key, (mandiCountMap.get(key) ?? 0) + 1);
    }
    const mostActiveMandis = [...mandiCountMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([mandiName, observations]) => ({ mandiName, observations }));

    // Average offer response time (hours between submit and first non-submit event)
    const responseHours: number[] = [];
    for (const o of allOffers) {
      const sorted = [...(o.events ?? [])].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      );
      if (sorted.length >= 2) {
        const diffHrs =
          (sorted[1].createdAt.getTime() - sorted[0].createdAt.getTime()) /
          3_600_000;
        if (diffHrs >= 0) responseHours.push(diffHrs);
      }
    }
    const avgOfferResponseHours =
      responseHours.length > 0
        ? Math.round(
            (responseHours.reduce((s, h) => s + h, 0) / responseHours.length) *
              10,
          ) / 10
        : null;

    return {
      metrics: {
        totalUsers,
        activeFarmers,
        activeBuyers,
        activeCrops,
        activeMandis,
        activeListings,
        totalOffers,
        completedOffers,
        openDisputes,
        pendingPriceReviews: pendingPrices,
        flaggedPriceReviews: flaggedPrices,
        verifiedPrices,
        staleVerifiedPrices,
        avgOfferResponseHours,
      },
      mostListedCrops,
      mostActiveMandis,
      recentAuditLogs: recentAuditLogs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        createdAt: log.createdAt.toISOString(),
        actor: log.actor
          ? { id: log.actor.id, name: log.actor.name, role: log.actor.role }
          : null,
      })),
    };
  }

  async getDataQualityReport() {
    const [prices, mandis] = await Promise.all([
      this.marketPricesRepository.find({
        relations: ['crop', 'mandi', 'unit'],
        order: { observedAt: 'DESC' },
      }),
      this.mandisRepository.find({ where: { active: true } }),
    ]);

    const staleCutoffMs =
      Date.now() -
      MarketPricesService.STALE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

    // 1. Duplicate detection: same crop + mandi + grade + YYYY-MM-DD
    const seenKeys = new Map<string, number[]>();
    for (const p of prices) {
      const dateStr = p.observedAt.toISOString().slice(0, 10);
      const key = `${p.cropId}:${p.mandiId}:${p.grade.toLowerCase()}:${dateStr}`;
      const list = seenKeys.get(key) ?? [];
      list.push(p.id);
      seenKeys.set(key, list);
    }
    const duplicates = [...seenKeys.entries()]
      .filter(([, ids]) => ids.length > 1)
      .map(([key, ids]) => ({ key, observationIds: ids, count: ids.length }));

    // 2. Price anomalies (>35% off crop median per-kg)
    const pricesByCrop = new Map<number, number[]>();
    for (const p of prices) {
      if (p.status === PriceObservationStatus.REJECTED) continue;
      const arr = pricesByCrop.get(p.cropId) ?? [];
      arr.push(Number(p.normalizedPricePerKg));
      pricesByCrop.set(p.cropId, arr);
    }
    const medianByCrop = new Map<number, number>();
    for (const [cid, arr] of pricesByCrop.entries()) {
      const sorted = [...arr].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      medianByCrop.set(
        cid,
        sorted.length % 2 === 0
          ? (sorted[mid - 1] + sorted[mid]) / 2
          : sorted[mid],
      );
    }

    const anomalies: Array<{
      observationId: number;
      crop: string;
      mandi: string;
      pricePerKg: number;
      medianPerKg: number;
      deviationPct: number;
      status: string;
    }> = [];
    for (const p of prices) {
      if (p.status === PriceObservationStatus.REJECTED) continue;
      const med = medianByCrop.get(p.cropId);
      if (!med || med <= 0) continue;
      const val = Number(p.normalizedPricePerKg);
      const devPct = Math.round(((val - med) / med) * 1000) / 10;
      if (Math.abs(devPct) >= 35) {
        anomalies.push({
          observationId: p.id,
          crop: p.crop.nameEn,
          mandi: `${p.mandi.name} (${p.mandi.city})`,
          pricePerKg: val,
          medianPerKg: Math.round(med * 100) / 100,
          deviationPct: devPct,
          status: p.status,
        });
      }
    }

    // 3. Stale verified observations & mandis without verified updates
    const mandisWithVerified = new Set<number>();
    let staleCount = 0;
    for (const p of prices) {
      if (p.status === PriceObservationStatus.VERIFIED) {
        mandisWithVerified.add(p.mandiId);
        if (p.observedAt.getTime() < staleCutoffMs) staleCount++;
      }
    }
    const mandisMissingUpdates = mandis
      .filter((m) => !mandisWithVerified.has(m.id))
      .map((m) => ({ id: m.id, name: m.name, city: m.city }));

    return {
      summary: {
        totalObservations: prices.length,
        duplicateGroups: duplicates.length,
        priceAnomalies: anomalies.length,
        staleVerifiedCount: staleCount,
        mandisWithData: mandisWithVerified.size,
        mandisMissingUpdatesCount: mandisMissingUpdates.length,
      },
      duplicates: duplicates.slice(0, 15),
      anomalies: anomalies.slice(0, 15),
      mandisMissingUpdates: mandisMissingUpdates.slice(0, 20),
    };
  }

  async getFarmerSummary(farmerId: number) {
    const [listings, inventory] = await Promise.all([
      this.listingsRepository.find({
        where: { farmerId },
        relations: ['crop', 'unit'],
      }),
      this.inventoryRepository.find({
        where: { farmerId },
        relations: ['crop', 'unit'],
      }),
    ]);

    const totalListings = listings.length;
    const publishedListings = listings.filter(
      (l) => l.status === ListingStatus.PUBLISHED,
    ).length;
    const totalViews = listings.reduce((sum, l) => sum + l.viewCount, 0);

    const offers =
      listings.length === 0
        ? []
        : await this.offersRepository
            .createQueryBuilder('offer')
            .innerJoinAndSelect('offer.listing', 'listing')
            .innerJoinAndSelect('listing.crop', 'crop')
            .innerJoinAndSelect('listing.unit', 'unit')
            .where('listing.farmerId = :farmerId', { farmerId })
            .getMany();

    const acceptedOrCompleted = offers.filter(
      (o) =>
        o.status === OfferStatus.ACCEPTED || o.status === OfferStatus.COMPLETED,
    );
    const completedOffersCount = offers.filter(
      (o) => o.status === OfferStatus.COMPLETED,
    ).length;
    const acceptedTotalPkr = acceptedOrCompleted.reduce(
      (sum, o) => sum + Number(o.quantity) * Number(o.offeredPrice),
      0,
    );

    // Crop-wise selling performance
    const byCrop = new Map<
      string,
      { cropName: string; unitCode: string; deals: number; totalQty: number; totalRevenuePkr: number }
    >();
    for (const o of acceptedOrCompleted) {
      const cropName = o.listing.crop.nameEn;
      const unitCode = o.listing.unit.unitCode;
      const key = `${cropName}:${unitCode}`;
      const cur = byCrop.get(key) ?? {
        cropName,
        unitCode,
        deals: 0,
        totalQty: 0,
        totalRevenuePkr: 0,
      };
      cur.deals += 1;
      cur.totalQty += Number(o.quantity);
      cur.totalRevenuePkr += Number(o.quantity) * Number(o.offeredPrice);
      byCrop.set(key, cur);
    }

    const cropPerformance = [...byCrop.values()].map((item) => ({
      cropName: item.cropName,
      unitCode: item.unitCode,
      deals: item.deals,
      totalQty: Math.round(item.totalQty * 100) / 100,
      totalRevenuePkr: Math.round(item.totalRevenuePkr * 100) / 100,
      avgPricePerUnit:
        item.totalQty > 0
          ? Math.round((item.totalRevenuePkr / item.totalQty) * 100) / 100
          : 0,
    }));

    const inventoryRemainingCount = inventory.filter(
      (i) => Number(i.totalQuantity) - Number(i.soldQuantity) > 0,
    ).length;

    return {
      totalListings,
      publishedListings,
      totalViews,
      totalOffersReceived: offers.length,
      acceptedOffersCount: acceptedOrCompleted.length,
      completedOffersCount,
      acceptedOffersTotalPkr: Math.round(acceptedTotalPkr * 100) / 100,
      inventoryLotsCount: inventory.length,
      inventoryRemainingCount,
      cropPerformance,
    };
  }

  async getBuyerSummary(buyerId: number) {
    const offers = await this.offersRepository.find({
      where: { buyerId },
      relations: ['listing', 'listing.crop', 'listing.unit', 'listing.farmer'],
      order: { createdAt: 'DESC' },
    });

    const activeOffersCount = offers.filter(
      (o) =>
        o.status === OfferStatus.SUBMITTED ||
        o.status === OfferStatus.COUNTERED,
    ).length;
    const acceptedOrCompleted = offers.filter(
      (o) =>
        o.status === OfferStatus.ACCEPTED || o.status === OfferStatus.COMPLETED,
    );
    const completedOffersCount = offers.filter(
      (o) => o.status === OfferStatus.COMPLETED,
    ).length;

    const totalSpendPkr = acceptedOrCompleted.reduce(
      (sum, o) => sum + Number(o.quantity) * Number(o.offeredPrice),
      0,
    );

    const byCrop = new Map<
      string,
      { cropName: string; unitCode: string; deals: number; totalQty: number; totalSpendPkr: number }
    >();
    const suppliers = new Map<string, { farmerName: string; deals: number; totalSpendPkr: number }>();

    for (const o of acceptedOrCompleted) {
      const cropName = o.listing.crop.nameEn;
      const unitCode = o.listing.unit.unitCode;
      const val = Number(o.quantity) * Number(o.offeredPrice);

      const cKey = `${cropName}:${unitCode}`;
      const cCur = byCrop.get(cKey) ?? {
        cropName,
        unitCode,
        deals: 0,
        totalQty: 0,
        totalSpendPkr: 0,
      };
      cCur.deals += 1;
      cCur.totalQty += Number(o.quantity);
      cCur.totalSpendPkr += val;
      byCrop.set(cKey, cCur);

      const fName = o.listing.farmer?.name ?? `Farmer #${o.listing.farmerId}`;
      const fCur = suppliers.get(fName) ?? {
        farmerName: fName,
        deals: 0,
        totalSpendPkr: 0,
      };
      fCur.deals += 1;
      fCur.totalSpendPkr += val;
      suppliers.set(fName, fCur);
    }

    return {
      totalOffersSubmitted: offers.length,
      activeOffersCount,
      acceptedOffersCount: acceptedOrCompleted.length,
      completedOffersCount,
      totalSpendPkr: Math.round(totalSpendPkr * 100) / 100,
      cropPurchases: [...byCrop.values()].map((c) => ({
        cropName: c.cropName,
        unitCode: c.unitCode,
        deals: c.deals,
        totalQty: Math.round(c.totalQty * 100) / 100,
        totalSpendPkr: Math.round(c.totalSpendPkr * 100) / 100,
        avgPricePerUnit:
          c.totalQty > 0
            ? Math.round((c.totalSpendPkr / c.totalQty) * 100) / 100
            : 0,
      })),
      topSuppliers: [...suppliers.values()]
        .sort((a, b) => b.totalSpendPkr - a.totalSpendPkr)
        .slice(0, 5),
    };
  }

  async getSupplyDemandIntelligence() {
    const [publishedListings, activeOffers] = await Promise.all([
      this.listingsRepository.find({
        where: { status: ListingStatus.PUBLISHED },
        relations: ['crop', 'unit'],
      }),
      this.offersRepository
        .createQueryBuilder('o')
        .innerJoinAndSelect('o.listing', 'l')
        .innerJoinAndSelect('l.crop', 'c')
        .innerJoinAndSelect('l.unit', 'u')
        .where('o.status IN (:...statuses)', {
          statuses: [OfferStatus.SUBMITTED, OfferStatus.COUNTERED],
        })
        .getMany(),
    ]);

    const byCrop = new Map<
      number,
      {
        cropId: number;
        cropNameEn: string;
        cropNameUr: string | null;
        activeListings: number;
        availableSupplyKg: number;
        openBuyerOffers: number;
        requestedDemandKg: number;
      }
    >();

    for (const l of publishedListings) {
      const cur = byCrop.get(l.cropId) ?? {
        cropId: l.cropId,
        cropNameEn: l.crop.nameEn,
        cropNameUr: l.crop.nameUr,
        activeListings: 0,
        availableSupplyKg: 0,
        openBuyerOffers: 0,
        requestedDemandKg: 0,
      };
      cur.activeListings += 1;
      cur.availableSupplyKg +=
        Number(l.availableQuantity) * Number(l.unit.baseUnitFactor);
      byCrop.set(l.cropId, cur);
    }

    for (const o of activeOffers) {
      const cid = o.listing.cropId;
      const cur = byCrop.get(cid) ?? {
        cropId: cid,
        cropNameEn: o.listing.crop.nameEn,
        cropNameUr: o.listing.crop.nameUr,
        activeListings: 0,
        availableSupplyKg: 0,
        openBuyerOffers: 0,
        requestedDemandKg: 0,
      };
      cur.openBuyerOffers += 1;
      cur.requestedDemandKg +=
        Number(o.quantity) * Number(o.listing.unit.baseUnitFactor);
      byCrop.set(cid, cur);
    }

    return [...byCrop.values()]
      .map((item) => {
        const demandToSupplyRatio =
          item.availableSupplyKg > 0
            ? Math.round(
                (item.requestedDemandKg / item.availableSupplyKg) * 100,
              ) / 100
            : item.requestedDemandKg > 0
              ? 1
              : 0;
        const signal =
          demandToSupplyRatio >= 0.8
            ? 'High Demand'
            : demandToSupplyRatio >= 0.3
              ? 'Balanced'
              : 'High Supply';
        return {
          ...item,
          availableSupplyMaunds: Math.round((item.availableSupplyKg / 40) * 10) / 10,
          requestedDemandMaunds: Math.round((item.requestedDemandKg / 40) * 10) / 10,
          demandToSupplyRatio,
          signal,
        };
      })
      .sort((a, b) => b.activeListings + b.openBuyerOffers - (a.activeListings + a.openBuyerOffers));
  }
}
