import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CropsController } from './crops.controller';
import { CropsService } from './crops.service';
import { CropUnit } from './entities/crop-unit.entity';
import { Crop } from './entities/crop.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Crop, CropUnit])],
  controllers: [CropsController],
  providers: [CropsService, JwtAuthGuard, RolesGuard],
  exports: [CropsService, TypeOrmModule],
})
export class CropsModule {}
