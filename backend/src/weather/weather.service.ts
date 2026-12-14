import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Mandi } from '../mandis/entities/mandi.entity';

export type WeatherAdvisoryLevel = 'clear' | 'caution' | 'rain_alert';

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  conditionEn: string;
  conditionUr: string;
  tempMaxC: number;
  tempMinC: number;
  rainProbabilityPct: number;
  rainMm: number;
}

export interface CityWeatherAdvisory {
  city: string;
  latitude: number;
  longitude: number;
  available: boolean;
  source: string;
  fetchedAt: string;
  current: {
    tempC: number;
    humidityPct: number;
    windKmh: number;
    precipitationMm: number;
    weatherCode: number;
    conditionEn: string;
    conditionUr: string;
  } | null;
  forecast: DailyForecastItem[];
  advisory: {
    level: WeatherAdvisoryLevel;
    titleEn: string;
    titleUr: string;
    detailEn: string;
    detailUr: string;
  };
}

const PAKISTAN_CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  faisalabad: { lat: 31.4504, lng: 73.135 },
  lahore: { lat: 31.5204, lng: 74.3587 },
  multan: { lat: 30.1575, lng: 71.5249 },
  karachi: { lat: 24.8607, lng: 67.0011 },
  peshawar: { lat: 34.0151, lng: 71.5249 },
  quetta: { lat: 30.1798, lng: 66.975 },
  rawalpindi: { lat: 33.5651, lng: 73.0169 },
  islamabad: { lat: 33.6844, lng: 73.0479 },
  gujranwala: { lat: 32.1877, lng: 74.1945 },
  sargodha: { lat: 32.0836, lng: 72.6711 },
  bahawalpur: { lat: 29.3956, lng: 71.6836 },
  sahiwal: { lat: 30.6682, lng: 73.1114 },
  hyderabad: { lat: 25.396, lng: 68.3578 },
  sukkur: { lat: 27.7052, lng: 68.8574 },
  mardan: { lat: 34.1986, lng: 72.0404 },
  sialkot: { lat: 32.4945, lng: 74.5229 },
  okara: { lat: 30.8081, lng: 73.4458 },
  rahim_yar_khan: { lat: 28.4212, lng: 70.2989 },
  larkana: { lat: 27.559, lng: 68.212 },
  abbottabad: { lat: 34.1688, lng: 73.2215 },
};

function describeWmoCode(code: number): { en: string; ur: string } {
  if (code === 0) return { en: 'Clear sky', ur: 'صاف موسم' };
  if (code <= 3) return { en: 'Partly cloudy', ur: 'جزوی ابر آلود' };
  if (code === 45 || code === 48) return { en: 'Fog / Mist', ur: 'دھند' };
  if (code >= 51 && code <= 57) return { en: 'Light drizzle', ur: 'ہلکی بوندا باندی' };
  if (code >= 61 && code <= 67) return { en: 'Rain', ur: 'بارش' };
  if (code >= 80 && code <= 82) return { en: 'Rain showers', ur: 'بارش کے جھکڑ' };
  if (code >= 95) return { en: 'Thunderstorm', ur: 'آندھی اور گرج چمک' };
  return { en: 'Cloudy / Variable', ur: 'بدلتا ہوا موسم' };
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
  };
}

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  private readonly cache = new Map<
    string,
    { expiresAt: number; payload: CityWeatherAdvisory }
  >();
  private static readonly CACHE_TTL_MS = 30 * 60 * 1000;

  constructor(
    @InjectRepository(Mandi)
    private readonly mandisRepository: Repository<Mandi>,
  ) {}

  async getCityAdvisory(cityName: string): Promise<CityWeatherAdvisory> {
    const cleanCity = cityName.trim() || 'Lahore';
    const cacheKey = cleanCity.toLowerCase();
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload;
    }

    const coords = await this.resolveCoords(cleanCity);
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${coords.lat}&longitude=${coords.lng}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum` +
      `&forecast_days=5&timezone=Asia%2FKarachi`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }

      const data = (await res.json()) as OpenMeteoResponse;
      const curCode = data.current?.weather_code ?? 0;
      const curDesc = describeWmoCode(curCode);

      const times = data.daily?.time ?? [];
      const forecast: DailyForecastItem[] = times.map((date, idx) => {
        const wCode = data.daily?.weather_code?.[idx] ?? 0;
        const dDesc = describeWmoCode(wCode);
        return {
          date,
          weatherCode: wCode,
          conditionEn: dDesc.en,
          conditionUr: dDesc.ur,
          tempMaxC: Math.round(data.daily?.temperature_2m_max?.[idx] ?? 0),
          tempMinC: Math.round(data.daily?.temperature_2m_min?.[idx] ?? 0),
          rainProbabilityPct: Math.round(
            data.daily?.precipitation_probability_max?.[idx] ?? 0,
          ),
          rainMm:
            Math.round((data.daily?.precipitation_sum?.[idx] ?? 0) * 10) / 10,
        };
      });

      const advisory = this.buildAdvisory(
        cleanCity,
        data.current?.temperature_2m ?? 25,
        data.current?.wind_speed_10m ?? 0,
        forecast,
      );

      const payload: CityWeatherAdvisory = {
        city: cleanCity,
        latitude: coords.lat,
        longitude: coords.lng,
        available: true,
        source: 'Open-Meteo Live Weather API',
        fetchedAt: new Date().toISOString(),
        current: {
          tempC: Math.round(data.current?.temperature_2m ?? 0),
          humidityPct: Math.round(data.current?.relative_humidity_2m ?? 0),
          windKmh: Math.round(data.current?.wind_speed_10m ?? 0),
          precipitationMm:
            Math.round((data.current?.precipitation ?? 0) * 10) / 10,
          weatherCode: curCode,
          conditionEn: curDesc.en,
          conditionUr: curDesc.ur,
        },
        forecast,
        advisory,
      };

      this.cache.set(cacheKey, {
        expiresAt: Date.now() + WeatherService.CACHE_TTL_MS,
        payload,
      });
      return payload;
    } catch (err) {
      this.logger.warn(
        `Weather lookup failed for ${cleanCity}: ${err instanceof Error ? err.message : String(err)}`,
      );
      return {
        city: cleanCity,
        latitude: coords.lat,
        longitude: coords.lng,
        available: false,
        source: 'Open-Meteo (temporarily unavailable)',
        fetchedAt: new Date().toISOString(),
        current: null,
        forecast: [],
        advisory: {
          level: 'caution',
          titleEn: 'Live weather temporarily unavailable',
          titleUr: 'موسم کی تازہ صورتحال عارضی طور پر دستیاب نہیں',
          detailEn:
            'Check local weather before loading open grain trucks or harvesting.',
          detailUr:
            'فصل کی کٹائی یا کھلے ٹرک لوڈ کرنے سے پہلے مقامی موسم کی تصدیق کر لیں۔',
        },
      };
    }
  }

  private async resolveCoords(
    cityName: string,
  ): Promise<{ lat: number; lng: number }> {
    const key = cityName.toLowerCase().replace(/\s+/g, '_');
    if (PAKISTAN_CITY_COORDS[key]) {
      return PAKISTAN_CITY_COORDS[key];
    }

    const mandi = await this.mandisRepository
      .createQueryBuilder('m')
      .where('LOWER(m.city) = :c OR LOWER(m.district) = :c', {
        c: cityName.toLowerCase(),
      })
      .andWhere('m.latitude IS NOT NULL AND m.longitude IS NOT NULL')
      .getOne();

    if (mandi && mandi.latitude && mandi.longitude) {
      return { lat: Number(mandi.latitude), lng: Number(mandi.longitude) };
    }

    // Default to central Punjab (Lahore)
    return PAKISTAN_CITY_COORDS.lahore;
  }

  private buildAdvisory(
    city: string,
    tempC: number,
    windKmh: number,
    forecast: DailyForecastItem[],
  ): CityWeatherAdvisory['advisory'] {
    const next3 = forecast.slice(0, 3);
    const rainyDay = next3.find(
      (d) => d.rainProbabilityPct >= 50 || d.rainMm >= 3,
    );
    const maxTemp = Math.max(tempC, ...next3.map((d) => d.tempMaxC));

    if (rainyDay) {
      return {
        level: 'rain_alert',
        titleEn: `Rain Alert (${rainyDay.rainProbabilityPct}% chance on ${rainyDay.date})`,
        titleUr: `بارش کی تنبیہ (${rainyDay.date} کو ${rainyDay.rainProbabilityPct}% امکان)`,
        detailEn: `Cover grain bags with waterproof tarpaulin during transport to ${city} and avoid leaving harvested lots uncovered.`,
        detailUr: `${city} کی جانب ترسیل کے دوران بوریوں کو واٹر پروف ترپال سے ڈھانپیں اور کٹی ہوئی فصل کو کھلے آسمان تلے نہ چھوڑیں۔`,
      };
    }

    if (maxTemp >= 42 || windKmh >= 35) {
      return {
        level: 'caution',
        titleEn: `Heat / Wind Caution (${maxTemp}°C peak)`,
        titleUr: `گرمی / تیز ہوا کی احتیاط (زیادہ سے زیادہ ${maxTemp}°C)`,
        detailEn: `Transport perishable vegetables/fruits early morning or after sunset around ${city} to avoid weight loss.`,
        detailUr: `${city} کے لیے سبزیوں اور پھلوں کی ترسیل صبح سویرے یا شام کو کریں تاکہ وزن اور معیار متاثر نہ ہو۔`,
      };
    }

    return {
      level: 'clear',
      titleEn: `Favorable Transport & Harvest Window`,
      titleUr: `کٹائی اور ترسیل کے لیے سازگار موسم`,
      detailEn: `Low rain risk in ${city} over the next 3 days — good conditions for drying, loading, and mandi dispatch.`,
      detailUr: `آئندہ 3 دن ${city} میں بارش کا امکان کم ہے — فصل سکھانے، لوڈنگ اور منڈی بھیجنے کے لیے موسم مناسب ہے۔`,
    };
  }
}
