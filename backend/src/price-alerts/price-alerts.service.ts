import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import {
  MarketPrice,
  PriceObservationStatus,
} from '../market-prices/entities/market-price.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { CreatePriceAlertDto } from './dto/price-alerts.dto';
import { PriceAlert, PriceAlertCondition } from './entities/price-alert.entity';

export interface PriceAlertView {
  id: number;
  cropId: number;
  cropNameEn: string;
  cropNameUr: string | null;
  mandiId: number | null;
  mandiName: string | null;
  mandiCity: string | null;
  conditionType: PriceAlertCondition;
  unitCode: string;
  targetPrice: number;
  targetPricePerKg: number;
  active: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
  triggeredNow?: boolean;
}

@Injectable()
export class PriceAlertsService {
  private static readonly COOLDOWN_MS = 6 * 60 * 60 * 1000;

  constructor(
    @InjectRepository(PriceAlert)
    private readonly alertsRepository: Repository<PriceAlert>,
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
    @InjectRepository(MarketPrice)
    private readonly marketPricesRepository: Repository<MarketPrice>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createAlert(
    userId: number,
    dto: CreatePriceAlertDto,
  ): Promise<PriceAlertView> {
    const crop = await this.cropsRepository.findOne({
      where: { id: dto.cropId, active: true },
    });
    if (!crop) {
      throw new NotFoundException('Active crop not found');
    }

    let mandi: Mandi | null = null;
    if (dto.mandiId) {
      mandi = await this.mandisRepository.findOne({
        where: { id: dto.mandiId, active: true },
      });
      if (!mandi) {
        throw new NotFoundException('Active mandi not found');
      }
    }

    const existingCount = await this.alertsRepository.count({
      where: { userId },
    });
    if (existingCount >= 20) {
      throw new BadRequestException(
        'You can save up to 20 price alerts. Delete an old alert first.',
      );
    }

    const factor = dto.unitCode === 'maund' ? 40 : 1;
    const targetPerKg = dto.targetPrice / factor;

    const entity = this.alertsRepository.create({
      userId,
      cropId: crop.id,
      mandiId: mandi ? mandi.id : null,
      conditionType: dto.conditionType,
      unitCode: dto.unitCode,
      targetPrice: dto.targetPrice.toFixed(2),
      targetPricePerKg: targetPerKg.toFixed(4),
      active: true,
      lastTriggeredAt: null,
    });

    const saved = await this.alertsRepository.save(entity);

    // Check immediately against latest verified observation so user gets instant match feedback
    const latestPriceQb = this.marketPricesRepository
      .createQueryBuilder('mp')
      .innerJoinAndSelect('mp.crop', 'crop')
      .innerJoinAndSelect('mp.mandi', 'mandi')
      .where('mp.cropId = :cropId', { cropId: crop.id })
      .andWhere('mp.status = :status', {
        status: PriceObservationStatus.VERIFIED,
      });

    if (mandi) {
      latestPriceQb.andWhere('mp.mandiId = :mandiId', { mandiId: mandi.id });
    }

    const latestObs = await latestPriceQb
      .orderBy('mp.observedAt', 'DESC')
      .getOne();

    let triggeredNow = false;
    if (latestObs) {
      const obsPerKg = Number(latestObs.normalizedPricePerKg);
      if (this.matchesCondition(obsPerKg, targetPerKg, dto.conditionType)) {
        triggeredNow = true;
        const unitLabel = dto.unitCode === 'maund' ? 'maund (40 kg)' : 'kg';
        const displayObs = Math.round(obsPerKg * factor);
        await this.notificationsService.notify(
          userId,
          'price_alert_triggered',
          `Price Alert Matched: ${crop.nameEn}`,
          `${crop.nameEn} in ${latestObs.mandi.name} (${latestObs.mandi.city}) is currently PKR ${displayObs.toLocaleString()}/${unitLabel}, which is ${dto.conditionType} your target of PKR ${dto.targetPrice.toLocaleString()}/${unitLabel}.`,
        );
        saved.lastTriggeredAt = new Date();
        await this.alertsRepository.save(saved);
      }
    }

    const reloaded = await this.alertsRepository.findOneOrFail({
      where: { id: saved.id },
      relations: ['crop', 'mandi'],
    });
    return { ...this.toView(reloaded), triggeredNow };
  }

  async listForUser(userId: number): Promise<PriceAlertView[]> {
    const rows = await this.alertsRepository.find({
      where: { userId },
      relations: ['crop', 'mandi'],
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.toView(r));
  }

  async toggleAlert(userId: number, alertId: number): Promise<PriceAlertView> {
    const alert = await this.alertsRepository.findOne({
      where: { id: alertId, userId },
      relations: ['crop', 'mandi'],
    });
    if (!alert) {
      throw new NotFoundException('Price alert not found');
    }
    alert.active = !alert.active;
    await this.alertsRepository.save(alert);
    return this.toView(alert);
  }

  async deleteAlert(userId: number, alertId: number): Promise<{ deleted: true }> {
    const alert = await this.alertsRepository.findOne({
      where: { id: alertId, userId },
    });
    if (!alert) {
      throw new NotFoundException('Price alert not found');
    }
    await this.alertsRepository.remove(alert);
    return { deleted: true };
  }

  async evaluateAlertsForVerifiedPrice(params: {
    cropId: number;
    cropNameEn: string;
    mandiId: number;
    mandiName: string;
    mandiCity: string;
    normalizedPricePerKg: number;
  }): Promise<number> {
    const candidates = await this.alertsRepository
      .createQueryBuilder('alert')
      .where('alert.active = :active', { active: true })
      .andWhere('alert.cropId = :cropId', { cropId: params.cropId })
      .andWhere('(alert.mandiId IS NULL OR alert.mandiId = :mandiId)', {
        mandiId: params.mandiId,
      })
      .getMany();

    const now = Date.now();
    let triggeredCount = 0;

    for (const alert of candidates) {
      if (
        alert.lastTriggeredAt &&
        now - alert.lastTriggeredAt.getTime() < PriceAlertsService.COOLDOWN_MS
      ) {
        continue;
      }

      const targetPerKg = Number(alert.targetPricePerKg);
      if (
        !this.matchesCondition(
          params.normalizedPricePerKg,
          targetPerKg,
          alert.conditionType,
        )
      ) {
        continue;
      }

      const factor = alert.unitCode === 'maund' ? 40 : 1;
      const unitLabel = alert.unitCode === 'maund' ? 'maund (40 kg)' : 'kg';
      const currentDisplay = Math.round(params.normalizedPricePerKg * factor);
      const targetDisplay = Number(alert.targetPrice);

      await this.notificationsService.notify(
        alert.userId,
        'price_alert_triggered',
        `Price Alert: ${params.cropNameEn} (${params.mandiCity})`,
        `${params.cropNameEn} at ${params.mandiName} (${params.mandiCity}) reached PKR ${currentDisplay.toLocaleString()}/${unitLabel} (${alert.conditionType} your PKR ${targetDisplay.toLocaleString()} target).`,
      );

      alert.lastTriggeredAt = new Date();
      await this.alertsRepository.save(alert);
      triggeredCount += 1;
    }

    return triggeredCount;
  }

  private matchesCondition(
    actualPerKg: number,
    targetPerKg: number,
    condition: PriceAlertCondition,
  ): boolean {
    if (condition === PriceAlertCondition.ABOVE) {
      return actualPerKg >= targetPerKg;
    }
    return actualPerKg <= targetPerKg;
  }

  private toView(alert: PriceAlert): PriceAlertView {
    return {
      id: alert.id,
      cropId: alert.cropId,
      cropNameEn: alert.crop.nameEn,
      cropNameUr: alert.crop.nameUr,
      mandiId: alert.mandiId,
      mandiName: alert.mandi ? alert.mandi.name : null,
      mandiCity: alert.mandi ? alert.mandi.city : null,
      conditionType: alert.conditionType,
      unitCode: alert.unitCode,
      targetPrice: Number(alert.targetPrice),
      targetPricePerKg: Number(alert.targetPricePerKg),
      active: alert.active,
      lastTriggeredAt: alert.lastTriggeredAt
        ? alert.lastTriggeredAt.toISOString()
        : null,
      createdAt: alert.createdAt.toISOString(),
    };
  }
}
