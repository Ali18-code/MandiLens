import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { CompareMarketsDto, EstimateCostsDto } from './dto/profit-engine.dto';
import { ProfitEngineService } from './profit-engine.service';

@Controller('profit-engine')
export class ProfitEngineController {
  constructor(private readonly profitEngineService: ProfitEngineService) {}

  @Get('units')
  getUnits(@Query('cropId') cropId?: string) {
    const parsedId = cropId ? Number(cropId) : undefined;
    return this.profitEngineService.getSupportedUnits(
      parsedId && Number.isFinite(parsedId) ? parsedId : undefined,
    );
  }

  @Post('estimate-costs')
  @HttpCode(HttpStatus.OK)
  estimateCosts(@Body() dto: EstimateCostsDto) {
    return this.profitEngineService.estimateCosts(dto);
  }

  @Post('compare')
  @HttpCode(HttpStatus.OK)
  compareMarkets(@Body() dto: CompareMarketsDto) {
    return this.profitEngineService.compareMarkets(dto);
  }
}
