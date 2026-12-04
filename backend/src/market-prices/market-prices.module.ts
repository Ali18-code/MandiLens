import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { User } from '../users/entities/user.entity';
import { AuditLog } from './entities/audit-log.entity';
import { MarketPrice } from './entities/market-price.entity';
import { MarketPricesController } from './market-prices.controller';
import { MarketPricesService } from './market-prices.service';
import { WfpSyncService } from './wfp-sync.service';
import { PriceAlertsModule } from '../price-alerts/price-alerts.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MarketPrice,
      AuditLog,
      Crop,
      CropUnit,
      Mandi,
      User,
    ]),
    PriceAlertsModule,
  ],
  controllers: [MarketPricesController],
  providers: [MarketPricesService, WfpSyncService, JwtAuthGuard, RolesGuard],
  exports: [MarketPricesService, WfpSyncService, TypeOrmModule],
})
export class MarketPricesModule {}
