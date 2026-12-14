import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '../common/enums/user.enums';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { PriceAlertsService } from '../price-alerts/price-alerts.service';
import { User } from '../users/entities/user.entity';
import { AuditLog } from './entities/audit-log.entity';
import {
  MarketPrice,
  PriceObservationStatus,
} from './entities/market-price.entity';

const HDX_PACKAGE_URL =
  'https://data.humdata.org/api/3/action/package_show?id=wfp-food-prices-for-pakistan';

interface CropMapping {
  nameEn: string;
  nameUr: string;
  category: string;
  grade: string;
}

const WFP_CROP_MAP: Record<string, CropMapping> = {
  Wheat: {
    nameEn: 'Wheat',
    nameUr: 'گندم',
    category: 'Grains',
    grade: 'Standard',
  },
  'Rice (basmati, broken)': {
    nameEn: 'Basmati Rice',
    nameUr: 'باسمتی چاول',
    category: 'Grains',
    grade: 'Basmati (Broken)',
  },
  'Rice (coarse)': {
    nameEn: 'Coarse Rice (Irri)',
    nameUr: 'موٹا چاول',
    category: 'Grains',
    grade: 'Coarse',
  },
  'Beans(mash)': {
    nameEn: 'Mash Dal (Black Gram)',
    nameUr: 'دال ماش',
    category: 'Pulses',
    grade: 'Standard',
  },
  'Lentils (gram)': {
    nameEn: 'Chana Dal (Gram)',
    nameUr: 'دال چنا',
    category: 'Pulses',
    grade: 'Standard',
  },
  'Lentils (masur)': {
    nameEn: 'Masoor Dal (Red Lentils)',
    nameUr: 'دال مسور',
    category: 'Pulses',
    grade: 'Standard',
  },
  'Lentils (moong)': {
    nameEn: 'Moong Dal (Green Gram)',
    nameUr: 'دال مونگ',
    category: 'Pulses',
    grade: 'Standard',
  },
};

export interface WfpSyncResult {
  sourceName: string;
  datasetLastModified: string | null;
  monthsImported: number;
  latestObservedDate: string | null;
  marketsSynced: string[];
  cropsSynced: string[];
  insertedCount: number;
  skippedExistingCount: number;
}

export interface CsvImportResult {
  importedCount: number;
  skippedCount: number;
  errors: string[];
}

export interface AutoSyncStatus {
  enabled: boolean;
  intervalHours: number;
  isRunning: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
  lastResult: WfpSyncResult | null;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function titleCaseProvince(raw: string): string {
  return raw
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

@Injectable()
export class WfpSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WfpSyncService.name);
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private lastRunAt: string | null = null;
  private nextRunAt: string | null = null;
  private lastError: string | null = null;
  private lastResult: WfpSyncResult | null = null;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    @InjectRepository(CropUnit)
    private readonly cropUnitsRepository: Repository<CropUnit>,
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
    @InjectRepository(MarketPrice)
    private readonly marketPricesRepository: Repository<MarketPrice>,
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly priceAlertsService: PriceAlertsService,
  ) {}

  onModuleInit(): void {
    const enabled =
      this.configService.get<string>('AUTO_SYNC_WFP_ENABLED', 'true') ===
      'true';
    const intervalHours = Math.max(
      1,
      Number(this.configService.get<string>('AUTO_SYNC_INTERVAL_HOURS', '24')),
    );

    if (!enabled) {
      this.logger.log('Automatic daily WFP price sync is disabled via env.');
      return;
    }

    const intervalMs = intervalHours * 60 * 60 * 1000;
    this.nextRunAt = new Date(Date.now() + intervalMs).toISOString();

    this.timer = setInterval(() => {
      this.nextRunAt = new Date(Date.now() + intervalMs).toISOString();
      void this.runScheduledSync();
    }, intervalMs);
    this.timer.unref();

    this.logger.log(
      `Automatic daily WFP price sync enabled (every ${intervalHours}h; next check at ${this.nextRunAt}).`,
    );
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  getSyncStatus(): AutoSyncStatus {
    const enabled =
      this.configService.get<string>('AUTO_SYNC_WFP_ENABLED', 'true') ===
      'true';
    const intervalHours = Math.max(
      1,
      Number(this.configService.get<string>('AUTO_SYNC_INTERVAL_HOURS', '24')),
    );
    return {
      enabled,
      intervalHours,
      isRunning: this.isRunning,
      lastRunAt: this.lastRunAt,
      nextRunAt: this.nextRunAt,
      lastError: this.lastError,
      lastResult: this.lastResult,
    };
  }

  private async runScheduledSync(): Promise<void> {
    if (this.isRunning) return;
    try {
      const systemAdmin = await this.usersRepository.findOne({
        where: { role: UserRole.ADMIN },
        order: { id: 'ASC' },
      });
      if (!systemAdmin) {
        this.logger.warn(
          'Skipping scheduled WFP sync: no admin user found in database.',
        );
        return;
      }
      await this.syncFromHdxWfp(systemAdmin.id, 14);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      this.logger.error(`Scheduled daily WFP sync failed: ${msg}`);
    }
  }

  async syncFromHdxWfp(
    actorId: number,
    monthsBack = 14,
  ): Promise<WfpSyncResult> {
    if (this.isRunning) {
      throw new BadRequestException('A price sync is already in progress');
    }
    this.isRunning = true;
    this.lastRunAt = new Date().toISOString();
    this.lastError = null;
    try {
      const result = await this.executeWfpSync(actorId, monthsBack);
      this.lastResult = result;
      return result;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      this.isRunning = false;
    }
  }

  private async executeWfpSync(
    actorId: number,
    monthsBack: number,
  ): Promise<WfpSyncResult> {
    const { csvUrl, lastModified } = await this.resolveLatestWfpCsvUrl();

    const csvResponse = await fetch(csvUrl);
    if (!csvResponse.ok) {
      throw new BadGatewayException(
        `Failed to download WFP Pakistan CSV (HTTP ${csvResponse.status})`,
      );
    }

    const csvText = await csvResponse.text();
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) {
      throw new BadGatewayException('WFP Pakistan CSV returned no rows');
    }

    const headers = parseCsvLine(lines[0]);
    const col = Object.fromEntries(headers.map((h, idx) => [h, idx]));
    const requiredCols = [
      'date',
      'admin1',
      'market',
      'latitude',
      'longitude',
      'commodity',
      'unit',
      'pricetype',
      'currency',
      'price',
    ];
    for (const req of requiredCols) {
      if (col[req] === undefined) {
        throw new BadGatewayException(
          `WFP CSV schema changed; missing column "${req}"`,
        );
      }
    }

    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - monthsBack);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    const cropCache = new Map<string, { crop: Crop; kgUnit: CropUnit }>();
    const mandiCache = new Map<string, Mandi>();
    const marketsSynced = new Set<string>();
    const cropsSynced = new Set<string>();

    let insertedCount = 0;
    let skippedExistingCount = 0;
    let latestObservedDate: string | null = null;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line || line.startsWith('#')) continue;

      const row = parseCsvLine(line);
      const dateStr = row[col.date];
      if (!dateStr || dateStr < cutoffStr) continue;

      const currency = row[col.currency];
      const unitRaw = row[col.unit]?.toUpperCase();
      const commodityRaw = row[col.commodity];
      const priceVal = Number(row[col.price]);

      if (currency !== 'PKR' || unitRaw !== 'KG') continue;
      if (!Number.isFinite(priceVal) || priceVal <= 0) continue;

      const mapping = WFP_CROP_MAP[commodityRaw];
      if (!mapping) continue;

      const marketCity = row[col.market];
      const province = titleCaseProvince(row[col.admin1] || '');
      const priceType = row[col.pricetype] || 'Retail';
      const lat = Number(row[col.latitude]);
      const lng = Number(row[col.longitude]);

      if (!marketCity) continue;

      const { crop, kgUnit } = await this.ensureCropWithUnits(
        mapping,
        cropCache,
      );
      const mandi = await this.ensureNationwideMandi(
        marketCity,
        province,
        Number.isFinite(lat) ? lat : null,
        Number.isFinite(lng) ? lng : null,
        mandiCache,
      );

      marketsSynced.add(`${mandi.city} (${province || mandi.district})`);
      cropsSynced.add(crop.nameEn);
      if (!latestObservedDate || dateStr > latestObservedDate) {
        latestObservedDate = dateStr;
      }

      const observedAt = new Date(`${dateStr}T00:00:00.000Z`);
      const source = `UN WFP / HDX Pakistan Food Prices (${priceType}, Official Open Dataset)`;

      const existing = await this.marketPricesRepository.findOne({
        where: {
          cropId: crop.id,
          mandiId: mandi.id,
          unitId: kgUnit.id,
          grade: mapping.grade,
          observedAt,
          source,
        },
      });

      if (existing) {
        skippedExistingCount++;
        continue;
      }

      await this.marketPricesRepository.save(
        this.marketPricesRepository.create({
          cropId: crop.id,
          mandiId: mandi.id,
          unitId: kgUnit.id,
          grade: mapping.grade,
          price: priceVal.toFixed(2),
          normalizedPricePerKg: priceVal.toFixed(4),
          observedAt,
          source,
          status: PriceObservationStatus.VERIFIED,
          enteredById: actorId,
          reviewedById: actorId,
          reviewedAt: new Date(),
          reviewNote: `Synced from official UN WFP / HDX dataset (${commodityRaw})`,
          isSampleData: false,
        }),
      );
      insertedCount++;

      await this.priceAlertsService
        .evaluateAlertsForVerifiedPrice({
          cropId: crop.id,
          cropNameEn: crop.nameEn,
          mandiId: mandi.id,
          mandiName: mandi.name,
          mandiCity: mandi.city,
          normalizedPricePerKg: priceVal,
        })
        .catch(() => {
          // non-blocking alert evaluation
        });
    }

    await this.auditLogsRepository.save(
      this.auditLogsRepository.create({
        actorId,
        action: 'WFP_REAL_DATA_SYNCED',
        entityType: 'market_price',
        entityId: null,
        metadata: {
          datasetLastModified: lastModified,
          monthsBack,
          latestObservedDate,
          insertedCount,
          skippedExistingCount,
          marketsCount: marketsSynced.size,
          cropsCount: cropsSynced.size,
        },
      }),
    );

    this.logger.log(
      `WFP sync finished: +${insertedCount} new real observations (${skippedExistingCount} already present), latest date ${latestObservedDate ?? 'n/a'}`,
    );

    return {
      sourceName: 'UN WFP / HDX Pakistan Food Prices',
      datasetLastModified: lastModified,
      monthsImported: monthsBack,
      latestObservedDate,
      marketsSynced: [...marketsSynced].sort(),
      cropsSynced: [...cropsSynced].sort(),
      insertedCount,
      skippedExistingCount,
    };
  }

  async importDailyBulletinCsv(
    actorId: number,
    csvText: string,
    defaultSource = 'AMIS / Market Committee Daily Bulletin',
    autoVerify = true,
  ): Promise<CsvImportResult> {
    const lines = csvText
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      throw new BadRequestException(
        'CSV must include a header row and at least one data row',
      );
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const col = Object.fromEntries(headers.map((h, i) => [h, i]));

    const required = ['crop', 'mandi', 'city', 'unit', 'price', 'observed_at'];
    for (const key of required) {
      if (col[key] === undefined) {
        throw new BadRequestException(
          `CSV header missing required column "${key}". Required: crop, mandi, city, unit, price, observed_at (optional: district, grade, source)`,
        );
      }
    }

    let importedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const row = parseCsvLine(lines[i]);
      const rowNum = i + 1;

      const cropName = row[col.crop];
      const mandiName = row[col.mandi];
      const city = row[col.city];
      const district =
        (col.district !== undefined ? row[col.district] : '') || city;
      const unitCode = (row[col.unit] || '').toLowerCase();
      const grade =
        (col.grade !== undefined ? row[col.grade] : '') || 'Standard';
      const price = Number(row[col.price]);
      const observedRaw = row[col.observed_at];
      const source =
        (col.source !== undefined ? row[col.source] : '') || defaultSource;

      if (!cropName || !mandiName || !city || !unitCode) {
        errors.push(`Row ${rowNum}: missing crop, mandi, city, or unit.`);
        skippedCount++;
        continue;
      }
      if (!Number.isFinite(price) || price <= 0) {
        errors.push(`Row ${rowNum}: invalid price "${row[col.price]}".`);
        skippedCount++;
        continue;
      }

      const observedAt = new Date(observedRaw);
      if (Number.isNaN(observedAt.getTime())) {
        errors.push(`Row ${rowNum}: invalid date "${observedRaw}".`);
        skippedCount++;
        continue;
      }

      const crop = await this.cropsRepository
        .createQueryBuilder('c')
        .leftJoinAndSelect('c.units', 'u')
        .where('LOWER(c.nameEn) = :name', { name: cropName.toLowerCase() })
        .getOne();

      if (!crop) {
        errors.push(`Row ${rowNum}: crop "${cropName}" not found in catalog.`);
        skippedCount++;
        continue;
      }

      const unit = crop.units.find(
        (u) => u.unitCode.toLowerCase() === unitCode,
      );
      if (!unit) {
        errors.push(
          `Row ${rowNum}: unit "${unitCode}" not configured for "${crop.nameEn}".`,
        );
        skippedCount++;
        continue;
      }

      let mandi = await this.mandisRepository
        .createQueryBuilder('m')
        .where('LOWER(m.name) = :name AND LOWER(m.city) = :city', {
          name: mandiName.toLowerCase(),
          city: city.toLowerCase(),
        })
        .getOne();

      if (!mandi) {
        mandi = await this.mandisRepository.save(
          this.mandisRepository.create({
            name: mandiName,
            city,
            district,
            active: true,
          }),
        );
      }

      const duplicate = await this.marketPricesRepository.findOne({
        where: {
          cropId: crop.id,
          mandiId: mandi.id,
          unitId: unit.id,
          grade,
          observedAt,
          source,
        },
      });

      if (duplicate) {
        skippedCount++;
        continue;
      }

      const factor = Number(unit.baseUnitFactor);
      const perKg = price / factor;

      await this.marketPricesRepository.save(
        this.marketPricesRepository.create({
          cropId: crop.id,
          mandiId: mandi.id,
          unitId: unit.id,
          grade,
          price: price.toFixed(2),
          normalizedPricePerKg: perKg.toFixed(4),
          observedAt,
          source,
          status: autoVerify
            ? PriceObservationStatus.VERIFIED
            : PriceObservationStatus.PENDING,
          enteredById: actorId,
          reviewedById: autoVerify ? actorId : null,
          reviewedAt: autoVerify ? new Date() : null,
          reviewNote: autoVerify ? 'Imported via Admin CSV Bulletin' : null,
          isSampleData: false,
        }),
      );
      importedCount++;

      if (autoVerify) {
        await this.priceAlertsService
          .evaluateAlertsForVerifiedPrice({
            cropId: crop.id,
            cropNameEn: crop.nameEn,
            mandiId: mandi.id,
            mandiName: mandi.name,
            mandiCity: mandi.city,
            normalizedPricePerKg: perKg,
          })
          .catch(() => {
            // non-blocking alert evaluation
          });
      }
    }

    await this.auditLogsRepository.save(
      this.auditLogsRepository.create({
        actorId,
        action: 'PRICE_CSV_IMPORTED',
        entityType: 'market_price',
        entityId: null,
        metadata: {
          importedCount,
          skippedCount,
          errorsCount: errors.length,
          defaultSource,
        },
      }),
    );

    return { importedCount, skippedCount, errors };
  }

  private async resolveLatestWfpCsvUrl(): Promise<{
    csvUrl: string;
    lastModified: string | null;
  }> {
    let response: Response;
    try {
      response = await fetch(HDX_PACKAGE_URL);
    } catch (err) {
      throw new BadGatewayException(
        `Unable to reach HDX API (data.humdata.org): ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `HDX metadata API returned HTTP ${response.status}`,
      );
    }

    const payload = (await response.json()) as {
      result?: {
        resources?: Array<{
          name?: string;
          format?: string;
          url?: string;
          download_url?: string;
          last_modified?: string;
        }>;
      };
    };

    const resource = payload.result?.resources?.find(
      (r) =>
        r.format?.toUpperCase() === 'CSV' &&
        (r.url?.includes('wfp_food_prices_pak') ||
          r.name?.toLowerCase().includes('food prices')),
    );

    const csvUrl = resource?.download_url || resource?.url;
    if (!csvUrl) {
      throw new BadGatewayException(
        'Could not locate Pakistan Food Prices CSV resource on HDX',
      );
    }

    return { csvUrl, lastModified: resource?.last_modified ?? null };
  }

  private async ensureCropWithUnits(
    mapping: CropMapping,
    cache: Map<string, { crop: Crop; kgUnit: CropUnit }>,
  ): Promise<{ crop: Crop; kgUnit: CropUnit }> {
    const cached = cache.get(mapping.nameEn);
    if (cached) return cached;

    let crop = await this.cropsRepository.findOne({
      where: { nameEn: mapping.nameEn },
      relations: ['units'],
    });

    if (!crop) {
      crop = await this.cropsRepository.save(
        this.cropsRepository.create({
          nameEn: mapping.nameEn,
          nameUr: mapping.nameUr,
          category: mapping.category,
          active: true,
        }),
      );
      crop.units = [];
    }

    const defaultUnits = [
      { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
      {
        unitCode: 'maund',
        unitLabel: 'Maund (40 kg)',
        baseUnitFactor: '40.0000',
      },
      {
        unitCode: 'bag_50kg',
        unitLabel: '50 kg Bag',
        baseUnitFactor: '50.0000',
      },
      {
        unitCode: 'tonne',
        unitLabel: 'Metric Tonne (1000 kg)',
        baseUnitFactor: '1000.0000',
      },
    ];

    let kgUnit = crop.units?.find((u) => u.unitCode === 'kg');
    for (const def of defaultUnits) {
      const exists = crop.units?.find((u) => u.unitCode === def.unitCode);
      if (!exists) {
        const created = await this.cropUnitsRepository.save(
          this.cropUnitsRepository.create({
            cropId: crop.id,
            ...def,
          }),
        );
        if (def.unitCode === 'kg') kgUnit = created;
      }
    }

    if (!kgUnit) {
      kgUnit = await this.cropUnitsRepository.findOneOrFail({
        where: { cropId: crop.id, unitCode: 'kg' },
      });
    }

    const entry = { crop, kgUnit };
    cache.set(mapping.nameEn, entry);
    return entry;
  }

  private async ensureNationwideMandi(
    city: string,
    province: string,
    latitude: number | null,
    longitude: number | null,
    cache: Map<string, Mandi>,
  ): Promise<Mandi> {
    const key = city.toLowerCase();
    const cached = cache.get(key);
    if (cached) return cached;

    const mandiName = `Central Market ${city}`;
    let mandi = await this.mandisRepository.findOne({
      where: { name: mandiName, city },
    });

    if (!mandi) {
      mandi = await this.mandisRepository.save(
        this.mandisRepository.create({
          name: mandiName,
          city,
          district: city,
          address: province ? `${city}, ${province}, Pakistan` : `${city}, Pakistan`,
          latitude: latitude !== null ? latitude.toFixed(7) : null,
          longitude: longitude !== null ? longitude.toFixed(7) : null,
          active: true,
        }),
      );
    }

    cache.set(key, mandi);
    return mandi;
  }
}
