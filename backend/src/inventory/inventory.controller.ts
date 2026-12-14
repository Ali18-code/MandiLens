import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
import { CreateInventoryDto, UpdateInventoryDto } from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.FARMER)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  listMyInventory(@CurrentUser() user: AuthenticatedUser) {
    return this.inventoryService.listMyInventory(user.id);
  }

  @Post()
  createItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateInventoryDto,
  ) {
    return this.inventoryService.createItem(user.id, dto);
  }

  @Patch(':id')
  updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.inventoryService.updateItem(user.id, id, dto);
  }

  @Delete(':id')
  deleteItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.inventoryService.deleteItem(user.id, id);
  }
}
