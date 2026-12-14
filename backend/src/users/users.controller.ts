import {
  Body,
  Controller,
  Delete,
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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateSavedItemDto } from './dto/saved-item.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { SavedItemKind } from './entities/user-saved-item.entity';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findByIdWithProfile(user.id);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateOwnProfile(user.id, dto);
  }

  @Get('saved-items')
  listSavedItems(
    @CurrentUser() user: AuthenticatedUser,
    @Query('kind') kind?: SavedItemKind,
  ) {
    return this.usersService.listSavedItems(user.id, kind);
  }

  @Post('saved-items')
  createSavedItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSavedItemDto,
  ) {
    return this.usersService.createSavedItem(user.id, dto);
  }

  @Delete('saved-items/:id')
  deleteSavedItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.deleteSavedItem(user.id, id);
  }
}
