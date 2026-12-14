import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user.enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ReportsService } from './reports.service';

@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('admin/reports/overview')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getAdminOverview() {
    return this.reportsService.getAdminOverview();
  }

  @Get('admin/reports/data-quality')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getDataQualityReport() {
    return this.reportsService.getDataQualityReport();
  }

  @Get('reports/farmer-summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FARMER)
  getFarmerSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.reportsService.getFarmerSummary(user.id);
  }

  @Get('reports/buyer-summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUYER)
  getBuyerSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.reportsService.getBuyerSummary(user.id);
  }

  @Get('reports/supply-demand')
  getSupplyDemandIntelligence() {
    return this.reportsService.getSupplyDemandIntelligence();
  }
}
