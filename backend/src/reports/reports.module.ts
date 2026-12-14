import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Crop } from '../crops/entities/crop.entity';
import { FarmInventory } from '../inventory/entities/farm-inventory.entity';
import { CropListing } from '../listings/entities/crop-listing.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { MarketPrice } from '../market-prices/entities/market-price.entity';
import { Offer } from '../offers/entities/offer.entity';
import { DisputeReport } from '../trust/entities/dispute-report.entity';
import { User } from '../users/entities/user.entity';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Crop,
      Mandi,
      MarketPrice,
      CropListing,
      Offer,
      AuditLog,
      FarmInventory,
      DisputeReport,
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService, JwtAuthGuard, RolesGuard],
  exports: [ReportsService],
})
export class ReportsModule {}
