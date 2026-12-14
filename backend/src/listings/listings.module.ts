import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { AuditLog } from '../market-prices/entities/audit-log.entity';
import { Offer } from '../offers/entities/offer.entity';
import { CropListing } from './entities/crop-listing.entity';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CropListing, Crop, CropUnit, Offer, AuditLog]),
  ],
  controllers: [ListingsController],
  providers: [ListingsService, JwtAuthGuard, RolesGuard],
  exports: [ListingsService, TypeOrmModule],
})
export class ListingsModule {}
