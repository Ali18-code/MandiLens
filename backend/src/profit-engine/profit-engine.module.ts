import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { MarketPrice } from '../market-prices/entities/market-price.entity';
import { TransportEstimate } from './entities/transport-estimate.entity';
import { ProfitEngineController } from './profit-engine.controller';
import { ProfitEngineService } from './profit-engine.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Crop,
      CropUnit,
      Mandi,
      MarketPrice,
      TransportEstimate,
    ]),
  ],
  controllers: [ProfitEngineController],
  providers: [ProfitEngineService],
  exports: [ProfitEngineService],
})
export class ProfitEngineModule {}
