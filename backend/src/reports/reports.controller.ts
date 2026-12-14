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
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('admin/reports/overview')
  @Roles(UserRole.ADMIN)
  getAdminOverview() {
    return this.reportsService.getAdminOverview();
  }

  @Get('reports/farmer-summary')
  @Roles(UserRole.FARMER)
  getFarmerSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.reportsService.getFarmerSummary(user.id);
  }
}
