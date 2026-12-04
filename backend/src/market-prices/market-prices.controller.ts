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
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user.enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  CreateMarketPriceDto,
  ImportCsvPricesDto,
  ListMarketPricesQueryDto,
  PriceHistoryQueryDto,
  ReviewMarketPriceDto,
  SyncWfpDto,
} from './dto/market-prices.dto';
import { MarketPricesService } from './market-prices.service';
import { WfpSyncService } from './wfp-sync.service';

@Controller()
export class MarketPricesController {
  constructor(
    private readonly marketPricesService: MarketPricesService,
    private readonly wfpSyncService: WfpSyncService,
  ) {}

  @Get('market-prices')
  searchPublicPrices(@Query() query: ListMarketPricesQueryDto) {
    return this.marketPricesService.searchPublicPrices(query);
  }

  @Get('market-prices/history')
  getPriceHistory(@Query() query: PriceHistoryQueryDto) {
    return this.marketPricesService.getHistory(query);
  }

  @Get('reporter/market-prices')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.REPORTER, UserRole.ADMIN)
  listOwnSubmissions(@CurrentUser() user: AuthenticatedUser) {
    return this.marketPricesService.listReporterObservations(user.id);
  }

  @Post('reporter/market-prices')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.REPORTER, UserRole.ADMIN)
  submitObservation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMarketPriceDto,
  ) {
    return this.marketPricesService.createObservation(user.id, dto);
  }

  @Get('admin/market-prices')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  listAdminObservations(@Query() query: ListMarketPricesQueryDto) {
    return this.marketPricesService.listAdminObservations(query);
  }

  @Patch('admin/market-prices/:id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  reviewObservation(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewMarketPriceDto,
  ) {
    return this.marketPricesService.reviewObservation(admin.id, id, dto);
  }

  @Get('admin/market-prices/sync-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getSyncStatus() {
    return this.wfpSyncService.getSyncStatus();
  }

  @Post('admin/market-prices/sync-wfp')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  syncRealWfpData(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: SyncWfpDto,
  ) {
    const months = Math.min(Math.max(dto.monthsBack ?? 14, 1), 36);
    return this.wfpSyncService.syncFromHdxWfp(admin.id, months);
  }

  @Post('admin/market-prices/import-csv')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  importDailyBulletinCsv(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: ImportCsvPricesDto,
  ) {
    return this.wfpSyncService.importDailyBulletinCsv(
      admin.id,
      dto.csvText,
      dto.defaultSource,
      dto.autoVerify ?? true,
    );
  }
}
