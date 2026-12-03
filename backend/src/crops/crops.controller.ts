import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user.enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CropsService } from './crops.service';
import {
  CreateCropDto,
  CreateCropUnitDto,
  ListCropsQueryDto,
  UpdateCropDto,
  UpdateCropUnitDto,
} from './dto/crops.dto';

@Controller()
export class CropsController {
  constructor(private readonly cropsService: CropsService) {}

  @Get('crops')
  listPublicCrops(@Query() query: ListCropsQueryDto) {
    return this.cropsService.listCrops(query, false);
  }

  @Get('admin/crops')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  listAdminCrops(@Query() query: ListCropsQueryDto) {
    return this.cropsService.listCrops(query, true);
  }

  @Post('admin/crops')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  createCrop(@Body() dto: CreateCropDto) {
    return this.cropsService.createCrop(dto);
  }

  @Patch('admin/crops/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateCrop(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCropDto,
  ) {
    return this.cropsService.updateCrop(id, dto);
  }

  @Post('admin/crops/:id/units')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  addCropUnit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateCropUnitDto,
  ) {
    return this.cropsService.addCropUnit(id, dto);
  }

  @Patch('admin/crops/:cropId/units/:unitId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateCropUnit(
    @Param('cropId', ParseIntPipe) cropId: number,
    @Param('unitId', ParseIntPipe) unitId: number,
    @Body() dto: UpdateCropUnitDto,
  ) {
    return this.cropsService.updateCropUnit(cropId, unitId, dto);
  }
}
