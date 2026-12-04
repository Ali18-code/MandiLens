import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { MarketPrice } from '../market-prices/entities/market-price.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { PriceAlert } from './entities/price-alert.entity';
import { PriceAlertsController } from './price-alerts.controller';
import { PriceAlertsService } from './price-alerts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PriceAlert, Crop, Mandi, MarketPrice]),
    NotificationsModule,
  ],
  controllers: [PriceAlertsController],
  providers: [PriceAlertsService, JwtAuthGuard],
  exports: [PriceAlertsService],
})
export class PriceAlertsModule {}
