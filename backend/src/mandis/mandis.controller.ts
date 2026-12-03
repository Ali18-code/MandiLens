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
import {
  CreateMandiDto,
  ListMandisQueryDto,
  UpdateMandiDto,
} from './dto/mandis.dto';
import { MandisService } from './mandis.service';

@Controller()
export class MandisController {
  constructor(private readonly mandisService: MandisService) {}

  @Get('mandis')
  listPublicMandis(@Query() query: ListMandisQueryDto) {
    return this.mandisService.listMandis(query, false);
  }

  @Get('admin/mandis')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  listAdminMandis(@Query() query: ListMandisQueryDto) {
    return this.mandisService.listMandis(query, true);
  }

  @Post('admin/mandis')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  createMandi(@Body() dto: CreateMandiDto) {
    return this.mandisService.createMandi(dto);
  }

  @Patch('admin/mandis/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateMandi(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMandiDto,
  ) {
    return this.mandisService.updateMandi(id, dto);
  }
}
