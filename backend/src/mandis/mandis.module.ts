import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Mandi } from './entities/mandi.entity';
import { MandisController } from './mandis.controller';
import { MandisService } from './mandis.service';

@Module({
  imports: [TypeOrmModule.forFeature([Mandi])],
  controllers: [MandisController],
  providers: [MandisService, JwtAuthGuard, RolesGuard],
  exports: [MandisService, TypeOrmModule],
})
export class MandisModule {}
