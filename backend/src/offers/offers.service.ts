import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UserRole } from '../common/enums/user.enums';
import {
  CropListing,
  ListingStatus,
} from '../listings/entities/crop-listing.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { CreateOfferDto, RespondOfferDto } from './dto/offers.dto';
import { OfferEvent } from './entities/offer-event.entity';
import { Offer, OfferStatus } from './entities/offer.entity';
import {
  validateOfferQuantity,
  validateOfferTransition,
} from './offer-rules';

export interface OfferEventView {
  id: number;
  oldStatus: string | null;
  newStatus: string;
  offeredPrice: number | null;
  quantity: number | null;
  note: string | null;
  createdAt: string;
  actor: {
    id: number;
    name: string;
    role: string;
  };
}

export interface OfferView {
  id: number;
  listingId: number;
  buyerId: number;
  quantity: number;
  offeredPrice: number;
  totalValue: number;
  validUntil: string;
  note: string | null;
  status: OfferStatus;
  lastActionById: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  listing: {
    id: number;
    farmerId: number;
    farmerName: string;
    cropNameEn: string;
    cropNameUr: string | null;
    unitCode: string;
    unitLabel: string;
    grade: string;
    expectedPrice: number;
    availableQuantity: number;
    location: string;
    status: ListingStatus;
  };
  buyer: {
    id: number;
    name: string;
    businessName: string | null;
    district: string | null;
    verificationStatus: string;
    phone: string | null;
  };
  events: OfferEventView[];
}

@Injectable()
export class OffersService {
  constructor(
    @InjectRepository(Offer)
    private readonly offersRepository: Repository<Offer>,
    @InjectRepository(CropListing)
    private readonly listingsRepository: Repository<CropListing>,
    private readonly dataSource: DataSource,
  ) {}

  async submitOffer(
    buyerId: number,
    listingId: number,
    dto: CreateOfferDto,
  ): Promise<OfferView> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException('Crop listing not found');
    }
    if (listing.status !== ListingStatus.PUBLISHED) {
      throw new BadRequestException(
        `Cannot submit an offer on a ${listing.status} listing`,
      );
    }
    if (listing.farmerId === buyerId) {
      throw new ForbiddenException('You cannot submit an offer on your own listing');
    }

    const qtyCheck = validateOfferQuantity(
      dto.quantity,
      Number(listing.availableQuantity),
    );
    if (!qtyCheck.valid) {
      throw new BadRequestException(qtyCheck.reason);
    }

    const validUntil = new Date(dto.validUntil);
    if (Number.isNaN(validUntil.getTime()) || validUntil.getTime() <= Date.now()) {
      throw new BadRequestException('Offer validity period must be in the future');
    }

    const createdId = await this.dataSource.transaction(async (manager) => {
      const offer = manager.create(Offer, {
        listingId: listing.id,
        buyerId,
        quantity: dto.quantity.toFixed(2),
        offeredPrice: dto.offeredPrice.toFixed(2),
        validUntil,
        note: dto.note?.trim() || null,
        status: OfferStatus.SUBMITTED,
        lastActionById: buyerId,
      });
      const savedOffer = await manager.save(Offer, offer);

      await manager.save(
        OfferEvent,
        manager.create(OfferEvent, {
          offerId: savedOffer.id,
          actorId: buyerId,
          oldStatus: null,
          newStatus: OfferStatus.SUBMITTED,
          offeredPrice: dto.offeredPrice.toFixed(2),
          quantity: dto.quantity.toFixed(2),
          note: dto.note?.trim() || null,
        }),
      );

      await manager.save(
        AuditLog,
        manager.create(AuditLog, {
          actorId: buyerId,
          action: 'OFFER_SUBMITTED',
          entityType: 'offer',
          entityId: savedOffer.id,
          metadata: {
            listingId: listing.id,
            quantity: dto.quantity,
            offeredPrice: dto.offeredPrice,
          },
        }),
      );

      await manager.save(
        Notification,
        manager.create(Notification, {
          userId: listing.farmerId,
          type: 'offer_received',
          title: `New buyer offer on listing #${listing.id}`,
          message: `A buyer offered PKR ${dto.offeredPrice.toLocaleString()} for ${dto.quantity} units on your listing #${listing.id}.`,
        }),
      );

      return savedOffer.id;
    });

    const full = await this.loadOfferWithRelations(createdId);
    return this.toView(full);
  }

  async listMyOffers(userId: number, role: UserRole): Promise<OfferView[]> {
    await this.markExpiredOffers();

    const qb = this.buildBaseOfferQuery().orderBy('offer.createdAt', 'DESC');

    if (role === UserRole.BUYER) {
      qb.where('offer.buyerId = :userId', { userId });
    } else if (role === UserRole.FARMER) {
      qb.where('listing.farmerId = :userId', { userId });
    } else {
      throw new ForbiddenException(
        'Only farmers and buyers can view personal offers',
      );
    }

    const rows = await qb.getMany();
    return rows.map((row) => this.toView(row));
  }

  async respondToOffer(
    actorId: number,
    offerId: number,
    dto: RespondOfferDto,
  ): Promise<OfferView> {
    await this.dataSource.transaction(async (manager) => {
      const offer = await manager.findOne(Offer, {
        where: { id: offerId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!offer) {
        throw new NotFoundException('Offer not found');
      }

      const listing = await manager.findOne(CropListing, {
        where: { id: offer.listingId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!listing) {
        throw new NotFoundException('Listing associated with this offer not found');
      }

      const now = new Date();
      const isExpired =
        (offer.status === OfferStatus.SUBMITTED ||
          offer.status === OfferStatus.COUNTERED) &&
        offer.validUntil.getTime() <= now.getTime();

      if (isExpired) {
        const prev = offer.status;
        offer.status = OfferStatus.EXPIRED;
        await manager.save(Offer, offer);
        await manager.save(
          OfferEvent,
          manager.create(OfferEvent, {
            offerId: offer.id,
            actorId,
            oldStatus: prev,
            newStatus: OfferStatus.EXPIRED,
            note: 'Offer validity period passed',
          }),
        );
        throw new BadRequestException('Offer validity period has expired');
      }

      const transition = validateOfferTransition({
        currentStatus: offer.status,
        action: dto.action,
        actorId,
        farmerId: listing.farmerId,
        buyerId: offer.buyerId,
        lastActionById: offer.lastActionById,
        isExpired: false,
      });

      if (!transition.allowed || !transition.nextStatus) {
        if (
          actorId !== listing.farmerId &&
          actorId !== offer.buyerId
        ) {
          throw new ForbiddenException(transition.reason);
        }
        if (
          dto.action === 'accept' &&
          offer.status === OfferStatus.SUBMITTED &&
          actorId === offer.buyerId
        ) {
          throw new ForbiddenException(transition.reason);
        }
        throw new BadRequestException(transition.reason);
      }

      const oldStatus = offer.status;
      const nextStatus = transition.nextStatus;

      if (dto.action === 'counter') {
        const nextPrice = dto.counterPrice ?? Number(offer.offeredPrice);
        const nextQty = dto.counterQuantity ?? Number(offer.quantity);

        if (dto.counterPrice === undefined && dto.counterQuantity === undefined) {
          throw new BadRequestException(
            'Provide a counterPrice or counterQuantity when countering an offer',
          );
        }

        const qtyCheck = validateOfferQuantity(
          nextQty,
          Number(listing.availableQuantity),
        );
        if (!qtyCheck.valid) {
          throw new BadRequestException(qtyCheck.reason);
        }

        offer.offeredPrice = nextPrice.toFixed(2);
        offer.quantity = nextQty.toFixed(2);

        if (dto.validUntil) {
          const nextValid = new Date(dto.validUntil);
          if (
            Number.isNaN(nextValid.getTime()) ||
            nextValid.getTime() <= now.getTime()
          ) {
            throw new BadRequestException(
              'Updated offer validity must be in the future',
            );
          }
          offer.validUntil = nextValid;
        }
      }

      if (dto.action === 'accept') {
        if (listing.status !== ListingStatus.PUBLISHED) {
          throw new ConflictException(
            `Listing is ${listing.status} and cannot accept offers`,
          );
        }
        const avail = Number(listing.availableQuantity);
        const offerQty = Number(offer.quantity);
        if (offerQty > avail) {
          throw new ConflictException(
            `Cannot accept offer: requested quantity (${offerQty}) exceeds remaining available quantity (${avail}).`,
          );
        }

        const remaining = Math.round((avail - offerQty) * 100) / 100;
        listing.availableQuantity = remaining.toFixed(2);
        if (remaining <= 0) {
          listing.status = ListingStatus.CLOSED;
        }
        await manager.save(CropListing, listing);
      }

      if (dto.action === 'complete') {
        offer.completedAt = now;
      }

      offer.status = nextStatus;
      offer.lastActionById = actorId;
      if (dto.note !== undefined) {
        offer.note = dto.note.trim() || null;
      }
      await manager.save(Offer, offer);

      await manager.save(
        OfferEvent,
        manager.create(OfferEvent, {
          offerId: offer.id,
          actorId,
          oldStatus,
          newStatus: nextStatus,
          offeredPrice: offer.offeredPrice,
          quantity: offer.quantity,
          note: dto.note?.trim() || null,
        }),
      );

      await manager.save(
        AuditLog,
        manager.create(AuditLog, {
          actorId,
          action: `OFFER_${nextStatus.toUpperCase()}`,
          entityType: 'offer',
          entityId: offer.id,
          metadata: {
            listingId: listing.id,
            oldStatus,
            newStatus: nextStatus,
            quantity: Number(offer.quantity),
            offeredPrice: Number(offer.offeredPrice),
            remainingListingQty: Number(listing.availableQuantity),
          },
        }),
      );

      const recipientId =
        actorId === listing.farmerId ? offer.buyerId : listing.farmerId;
      await manager.save(
        Notification,
        manager.create(Notification, {
          userId: recipientId,
          type: 'offer_updated',
          title: `Offer #${offer.id} ${nextStatus}`,
          message: `Offer #${offer.id} on listing #${listing.id} is now ${nextStatus} (PKR ${Number(offer.offeredPrice).toLocaleString()} × ${Number(offer.quantity)}).`,
        }),
      );
    });

    const updated = await this.loadOfferWithRelations(offerId);
    return this.toView(updated);
  }

  private async markExpiredOffers(): Promise<void> {
    const expired = await this.offersRepository
      .createQueryBuilder('offer')
      .where('offer.status IN (:...statuses)', {
        statuses: [OfferStatus.SUBMITTED, OfferStatus.COUNTERED],
      })
      .andWhere('offer.validUntil <= :now', { now: new Date() })
      .getMany();

    if (expired.length === 0) return;

    await this.dataSource.transaction(async (manager) => {
      for (const offer of expired) {
        const oldStatus = offer.status;
        offer.status = OfferStatus.EXPIRED;
        await manager.save(Offer, offer);
        await manager.save(
          OfferEvent,
          manager.create(OfferEvent, {
            offerId: offer.id,
            actorId: offer.buyerId,
            oldStatus,
            newStatus: OfferStatus.EXPIRED,
            note: 'Offer validity period expired automatically',
          }),
        );
      }
    });
  }

  private buildBaseOfferQuery() {
    return this.offersRepository
      .createQueryBuilder('offer')
      .innerJoinAndSelect('offer.listing', 'listing')
      .innerJoinAndSelect('listing.crop', 'crop')
      .innerJoinAndSelect('listing.unit', 'unit')
      .innerJoinAndSelect('listing.farmer', 'farmer')
      .innerJoinAndSelect('offer.buyer', 'buyer')
      .leftJoinAndSelect('buyer.buyerProfile', 'buyerProfile')
      .leftJoinAndSelect('offer.events', 'events')
      .leftJoinAndSelect('events.actor', 'eventActor');
  }

  private async loadOfferWithRelations(offerId: number): Promise<Offer> {
    const offer = await this.buildBaseOfferQuery()
      .where('offer.id = :id', { id: offerId })
      .getOne();
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }
    return offer;
  }

  private toView(entity: Offer): OfferView {
    const qty = Number(entity.quantity);
    const price = Number(entity.offeredPrice);
    const showBuyerPhone = Boolean(entity.buyer.buyerProfile?.showPhonePublicly);

    const sortedEvents = [...(entity.events ?? [])].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    return {
      id: entity.id,
      listingId: entity.listingId,
      buyerId: entity.buyerId,
      quantity: qty,
      offeredPrice: price,
      totalValue: Math.round(qty * price * 100) / 100,
      validUntil: entity.validUntil.toISOString(),
      note: entity.note,
      status: entity.status,
      lastActionById: entity.lastActionById,
      completedAt: entity.completedAt ? entity.completedAt.toISOString() : null,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
      listing: {
        id: entity.listing.id,
        farmerId: entity.listing.farmerId,
        farmerName: entity.listing.farmer.name,
        cropNameEn: entity.listing.crop.nameEn,
        cropNameUr: entity.listing.crop.nameUr,
        unitCode: entity.listing.unit.unitCode,
        unitLabel: entity.listing.unit.unitLabel,
        grade: entity.listing.grade,
        expectedPrice: Number(entity.listing.expectedPrice),
        availableQuantity: Number(entity.listing.availableQuantity),
        location: entity.listing.location,
        status: entity.listing.status,
      },
      buyer: {
        id: entity.buyer.id,
        name: entity.buyer.name,
        businessName: entity.buyer.buyerProfile?.businessName ?? null,
        district: entity.buyer.buyerProfile?.district ?? null,
        verificationStatus: entity.buyer.verificationStatus,
        phone: showBuyerPhone ? entity.buyer.phone : null,
      },
      events: sortedEvents.map((ev) => ({
        id: ev.id,
        oldStatus: ev.oldStatus,
        newStatus: ev.newStatus,
        offeredPrice: ev.offeredPrice !== null ? Number(ev.offeredPrice) : null,
        quantity: ev.quantity !== null ? Number(ev.quantity) : null,
        note: ev.note,
        createdAt: ev.createdAt.toISOString(),
        actor: {
          id: ev.actor.id,
          name: ev.actor.name,
          role: ev.actor.role,
        },
      })),
    };
  }
}
