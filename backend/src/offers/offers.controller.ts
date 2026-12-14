import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user.enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateOfferDto, RespondOfferDto } from './dto/offers.dto';
import { OffersService } from './offers.service';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post('listings/:id/offers')
  @Roles(UserRole.BUYER)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  submitOffer(
    @CurrentUser() buyer: AuthenticatedUser,
    @Param('id', ParseIntPipe) listingId: number,
    @Body() dto: CreateOfferDto,
  ) {
    return this.offersService.submitOffer(buyer.id, listingId, dto);
  }

  @Get('offers/my')
  @Roles(UserRole.FARMER, UserRole.BUYER)
  listMyOffers(@CurrentUser() user: AuthenticatedUser) {
    return this.offersService.listMyOffers(user.id, user.role);
  }

  @Patch('offers/:id/respond')
  @Roles(UserRole.FARMER, UserRole.BUYER)
  respondToOffer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) offerId: number,
    @Body() dto: RespondOfferDto,
  ) {
    return this.offersService.respondToOffer(user.id, offerId, dto);
  }
}
