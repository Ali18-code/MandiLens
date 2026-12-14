import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CropListing } from '../listings/entities/crop-listing.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { OfferEvent } from './entities/offer-event.entity';
import { Offer } from './entities/offer.entity';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Offer,
      OfferEvent,
      CropListing,
      AuditLog,
      Notification,
    ]),
  ],
  controllers: [OffersController],
  providers: [OffersService, JwtAuthGuard, RolesGuard],
  exports: [OffersService, TypeOrmModule],
})
export class OffersModule {}
