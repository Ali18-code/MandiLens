import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole, VerificationStatus } from '../common/enums/user.enums';
import { CropListing } from '../listings/entities/crop-listing.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { Offer, OfferStatus } from '../offers/entities/offer.entity';
import { User } from '../users/entities/user.entity';
import {
  CreateDisputeDto,
  CreateReviewDto,
  UpdateDisputeDto,
} from './dto/trust.dto';
import { DisputeReport, DisputeStatus } from './entities/dispute-report.entity';
import { Review } from './entities/review.entity';

export interface TrustScoreFactor {
  label: string;
  points: number;
  detail: string;
}

export interface TrustScoreResponse {
  userId: number;
  userName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  score: number;
  tier: 'High Trust' | 'Standard' | 'Needs Attention';
  completedTransactions: number;
  reviewCount: number;
  averageRating: number | null;
  openDisputes: number;
  factors: TrustScoreFactor[];
}

@Injectable()
export class TrustService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewsRepository: Repository<Review>,
    @InjectRepository(DisputeReport)
    private readonly disputesRepository: Repository<DisputeReport>,
    @InjectRepository(Offer)
    private readonly offersRepository: Repository<Offer>,
    @InjectRepository(CropListing)
    private readonly listingsRepository: Repository<CropListing>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  async getTrustScore(userId: number): Promise<TrustScoreResponse> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [completedAsBuyer, completedAsFarmer, reviews, openDisputes] =
      await Promise.all([
        this.offersRepository.count({
          where: { buyerId: userId, status: OfferStatus.COMPLETED },
        }),
        this.offersRepository
          .createQueryBuilder('o')
          .innerJoin('o.listing', 'l')
          .where('l.farmerId = :userId', { userId })
          .andWhere('o.status = :status', { status: OfferStatus.COMPLETED })
          .getCount(),
        this.reviewsRepository.find({ where: { revieweeId: userId } }),
        this.disputesRepository
          .createQueryBuilder('d')
          .where('d.status IN (:...statuses)', {
            statuses: ['open', 'investigating'],
          })
          .andWhere(
            `(d.targetType = 'user' AND d.targetId = :userId) OR (d.targetType = 'listing' AND d.targetId IN (SELECT id FROM crop_listings WHERE farmer_id = :userId))`,
            { userId },
          )
          .getCount(),
      ]);

    const completedTransactions = completedAsBuyer + completedAsFarmer;
    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Math.round(
            (reviews.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10,
          ) / 10
        : null;

    const factors: TrustScoreFactor[] = [
      {
        label: 'Account Base',
        points: 40,
        detail: 'Active registered MandiLens account',
      },
    ];

    const verifyPoints =
      user.verificationStatus === VerificationStatus.VERIFIED
        ? 20
        : user.verificationStatus === VerificationStatus.PENDING
          ? 5
          : 0;
    factors.push({
      label: 'Identity Verification',
      points: verifyPoints,
      detail: `Verification status: ${user.verificationStatus}`,
    });

    const txPoints = Math.min(20, completedTransactions * 5);
    factors.push({
      label: 'Completed Transactions',
      points: txPoints,
      detail: `${completedTransactions} completed deal${completedTransactions === 1 ? '' : 's'} (+5 each, max +20)`,
    });

    const reviewPoints =
      averageRating !== null ? Math.round((averageRating / 5) * 20) : 0;
    factors.push({
      label: 'Validated Reviews',
      points: reviewPoints,
      detail:
        averageRating !== null
          ? `${averageRating}/5 average across ${reviewCount} verified review${reviewCount === 1 ? '' : 's'}`
          : 'No post-transaction reviews yet',
    });

    const disputePenalty = openDisputes > 0 ? -Math.min(45, openDisputes * 15) : 0;
    if (openDisputes > 0) {
      factors.push({
        label: 'Active Disputes',
        points: disputePenalty,
        detail: `${openDisputes} open/investigating dispute${openDisputes === 1 ? '' : 's'} (-15 each)`,
      });
    }

    const rawScore = factors.reduce((sum, f) => sum + f.points, 0);
    const score = Math.max(0, Math.min(100, rawScore));
    const tier: TrustScoreResponse['tier'] =
      score >= 75 ? 'High Trust' : score >= 50 ? 'Standard' : 'Needs Attention';

    return {
      userId: user.id,
      userName: user.name,
      role: user.role,
      verificationStatus: user.verificationStatus,
      score,
      tier,
      completedTransactions,
      reviewCount,
      averageRating,
      openDisputes,
      factors,
    };
  }

  async createReview(reviewerId: number, dto: CreateReviewDto) {
    const offer = await this.offersRepository.findOne({
      where: { id: dto.offerId },
      relations: ['listing'],
    });
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }
    if (offer.status !== OfferStatus.COMPLETED) {
      throw new BadRequestException(
        'Reviews can only be submitted after an offer transaction is marked completed',
      );
    }

    const isBuyer = offer.buyerId === reviewerId;
    const isFarmer = offer.listing.farmerId === reviewerId;
    if (!isBuyer && !isFarmer) {
      throw new ForbiddenException(
        'Only participants of this completed transaction can leave a review',
      );
    }

    const revieweeId = isBuyer ? offer.listing.farmerId : offer.buyerId;
    const existing = await this.reviewsRepository.findOne({
      where: { offerId: offer.id, reviewerId },
    });
    if (existing) {
      throw new ConflictException(
        'You have already submitted a review for this transaction',
      );
    }

    const saved = await this.reviewsRepository.save(
      this.reviewsRepository.create({
        offerId: offer.id,
        reviewerId,
        revieweeId,
        rating: dto.rating,
        comment: dto.comment?.trim() || null,
      }),
    );

    await this.notificationsRepository.save(
      this.notificationsRepository.create({
        userId: revieweeId,
        type: 'review_received',
        title: `New ${dto.rating}-star verified review`,
        message: `You received a ${dto.rating}/5 rating for completed offer #${offer.id}.`,
      }),
    );

    return {
      id: saved.id,
      offerId: saved.offerId,
      reviewerId: saved.reviewerId,
      revieweeId: saved.revieweeId,
      rating: saved.rating,
      comment: saved.comment,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async listUserReviews(userId: number) {
    const rows = await this.reviewsRepository.find({
      where: { revieweeId: userId },
      relations: ['reviewer'],
      order: { createdAt: 'DESC' },
      take: 30,
    });
    return rows.map((r) => ({
      id: r.id,
      offerId: r.offerId,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
      reviewer: {
        id: r.reviewer.id,
        name: r.reviewer.name,
        role: r.reviewer.role,
      },
    }));
  }

  async createDispute(reporterId: number, dto: CreateDisputeDto) {
    if (dto.targetType === 'listing') {
      const exists = await this.listingsRepository.findOne({
        where: { id: dto.targetId },
      });
      if (!exists) throw new NotFoundException('Target listing not found');
    } else if (dto.targetType === 'offer') {
      const exists = await this.offersRepository.findOne({
        where: { id: dto.targetId },
      });
      if (!exists) throw new NotFoundException('Target offer not found');
    } else if (dto.targetType === 'user') {
      const exists = await this.usersRepository.findOne({
        where: { id: dto.targetId },
      });
      if (!exists) throw new NotFoundException('Target user not found');
    }

    const saved = await this.disputesRepository.save(
      this.disputesRepository.create({
        reporterId,
        targetType: dto.targetType,
        targetId: dto.targetId,
        reason: dto.reason.trim(),
        details: dto.details?.trim() || null,
        status: 'open',
      }),
    );

    await this.auditLogsRepository.save(
      this.auditLogsRepository.create({
        actorId: reporterId,
        action: 'DISPUTE_REPORTED',
        entityType: dto.targetType,
        entityId: dto.targetId,
        metadata: { disputeId: saved.id, reason: saved.reason },
      }),
    );

    return this.toDisputeView(saved);
  }

  async listMyDisputes(userId: number) {
    const rows = await this.disputesRepository.find({
      where: { reporterId: userId },
      relations: ['reporter', 'resolvedBy'],
      order: { createdAt: 'DESC' },
    });
    return rows.map((d) => this.toDisputeView(d));
  }

  async listAllDisputes(status?: DisputeStatus) {
    const rows = await this.disputesRepository.find({
      where: status ? { status } : {},
      relations: ['reporter', 'resolvedBy'],
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return rows.map((d) => this.toDisputeView(d));
  }

  async updateDispute(adminId: number, id: number, dto: UpdateDisputeDto) {
    const existing = await this.disputesRepository.findOne({
      where: { id },
      relations: ['reporter', 'resolvedBy'],
    });
    if (!existing) {
      throw new NotFoundException('Dispute report not found');
    }

    const prevStatus = existing.status;
    existing.status = dto.status;
    if (dto.adminNote !== undefined) {
      existing.adminNote = dto.adminNote.trim() || null;
    }
    if (dto.status === 'resolved' || dto.status === 'dismissed') {
      existing.resolvedById = adminId;
    }

    const saved = await this.disputesRepository.save(existing);

    await this.auditLogsRepository.save(
      this.auditLogsRepository.create({
        actorId: adminId,
        action: 'DISPUTE_MODERATED',
        entityType: 'dispute',
        entityId: saved.id,
        metadata: {
          previousStatus: prevStatus,
          newStatus: saved.status,
          adminNote: saved.adminNote,
        },
      }),
    );

    await this.notificationsRepository.save(
      this.notificationsRepository.create({
        userId: saved.reporterId,
        type: 'dispute_updated',
        title: `Report #${saved.id} marked ${saved.status}`,
        message: saved.adminNote
          ? `Admin update on your ${saved.targetType} report: ${saved.adminNote}`
          : `Your ${saved.targetType} report #${saved.id} status changed to ${saved.status}.`,
      }),
    );

    const reloaded = await this.disputesRepository.findOneOrFail({
      where: { id: saved.id },
      relations: ['reporter', 'resolvedBy'],
    });
    return this.toDisputeView(reloaded);
  }

  private toDisputeView(d: DisputeReport) {
    return {
      id: d.id,
      targetType: d.targetType,
      targetId: d.targetId,
      reason: d.reason,
      details: d.details,
      status: d.status,
      adminNote: d.adminNote,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
      reporter: d.reporter
        ? { id: d.reporter.id, name: d.reporter.name, role: d.reporter.role }
        : { id: d.reporterId, name: 'User', role: 'unknown' },
      resolvedBy: d.resolvedBy
        ? { id: d.resolvedBy.id, name: d.resolvedBy.name }
        : null,
    };
  }
}
