import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CropListing } from '../listings/entities/crop-listing.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { Offer } from '../offers/entities/offer.entity';
import { User } from '../users/entities/user.entity';
import { DisputeReport } from './entities/dispute-report.entity';
import { Review } from './entities/review.entity';
import { TrustController } from './trust.controller';
import { TrustService } from './trust.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Review,
      DisputeReport,
      Offer,
      CropListing,
      User,
      AuditLog,
      Notification,
    ]),
  ],
  controllers: [TrustController],
  providers: [TrustService],
  exports: [TrustService],
})
export class TrustModule {}
