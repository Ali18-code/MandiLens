import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Crop } from '../crops/entities/crop.entity';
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
  ) {}

  async getAdminOverview() {
    const staleCutoff = new Date(
      Date.now() -
        MarketPricesService.STALE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000,
    );

    const [
      totalUsers,
      activeCrops,
      activeMandis,
      activeListings,
      totalOffers,
      pendingPrices,
      flaggedPrices,
      verifiedPrices,
      staleVerifiedPrices,
      recentAuditLogs,
    ] = await Promise.all([
      this.usersRepository.count(),
      this.cropsRepository.count({ where: { active: true } }),
      this.mandisRepository.count({ where: { active: true } }),
      this.listingsRepository.count({
        where: { status: ListingStatus.PUBLISHED },
      }),
      this.offersRepository.count(),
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
    ]);

    return {
      metrics: {
        totalUsers,
        activeCrops,
        activeMandis,
        activeListings,
        totalOffers,
        pendingPriceReviews: pendingPrices,
        flaggedPriceReviews: flaggedPrices,
        verifiedPrices,
        staleVerifiedPrices,
      },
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

  async getFarmerSummary(farmerId: number) {
    const listings = await this.listingsRepository.find({
      where: { farmerId },
    });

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
            .innerJoin('offer.listing', 'listing')
            .where('listing.farmerId = :farmerId', { farmerId })
            .getMany();

    const acceptedOffers = offers.filter(
      (o) => o.status === OfferStatus.ACCEPTED,
    );
    const acceptedTotalPkr = acceptedOffers.reduce(
      (sum, o) => sum + Number(o.quantity) * Number(o.offeredPrice),
      0,
    );

    return {
      totalListings,
      publishedListings,
      totalViews,
      totalOffersReceived: offers.length,
      acceptedOffersCount: acceptedOffers.length,
      acceptedOffersTotalPkr: Math.round(acceptedTotalPkr * 100) / 100,
    };
  }
}
