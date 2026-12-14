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
  CreateDisputeDto,
  CreateReviewDto,
  UpdateDisputeDto,
} from './dto/trust.dto';
import type { DisputeStatus } from './entities/dispute-report.entity';
import { TrustService } from './trust.service';

@Controller()
export class TrustController {
  constructor(private readonly trustService: TrustService) {}

  @Get('trust/score/:userId')
  getTrustScore(@Param('userId', ParseIntPipe) userId: number) {
    return this.trustService.getTrustScore(userId);
  }

  @Get('trust/reviews/:userId')
  listUserReviews(@Param('userId', ParseIntPipe) userId: number) {
    return this.trustService.listUserReviews(userId);
  }

  @Post('trust/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FARMER, UserRole.BUYER)
  createReview(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReviewDto,
  ) {
    return this.trustService.createReview(user.id, dto);
  }

  @Post('trust/disputes')
  @UseGuards(JwtAuthGuard)
  createDispute(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDisputeDto,
  ) {
    return this.trustService.createDispute(user.id, dto);
  }

  @Get('trust/disputes/my')
  @UseGuards(JwtAuthGuard)
  listMyDisputes(@CurrentUser() user: AuthenticatedUser) {
    return this.trustService.listMyDisputes(user.id);
  }

  @Get('admin/trust/disputes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  listAllDisputes(@Query('status') status?: DisputeStatus) {
    return this.trustService.listAllDisputes(status);
  }

  @Patch('admin/trust/disputes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateDispute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDisputeDto,
  ) {
    return this.trustService.updateDispute(user.id, id, dto);
  }
}
