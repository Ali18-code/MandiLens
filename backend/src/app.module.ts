import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { CropsModule } from './crops/crops.module';
import { HealthModule } from './health/health.module';
import { InventoryModule } from './inventory/inventory.module';
import { ListingsModule } from './listings/listings.module';
import { MandisModule } from './mandis/mandis.module';
import { MarketPricesModule } from './market-prices/market-prices.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OffersModule } from './offers/offers.module';
import { PriceAlertsModule } from './price-alerts/price-alerts.module';
import { ProfitEngineModule } from './profit-engine/profit-engine.module';
import { ReportsModule } from './reports/reports.module';
import { TrustModule } from './trust/trust.module';
import { UsersModule } from './users/users.module';
import { WeatherModule } from './weather/weather.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    JwtModule.register({
      global: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', '127.0.0.1'),
        port: Number(config.get<string>('DB_PORT', '3306')),
        username: config.get<string>('DB_USERNAME', 'root'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_DATABASE', 'mandilens'),
        charset: 'utf8mb4',
        timezone: 'Z',
        autoLoadEntities: true,
        synchronize: false,
        logging: config.get<string>('DB_LOGGING', 'false') === 'true',
        extra: {
          allowPublicKeyRetrieval: true,
        },
      }),
    }),
    HealthModule,
    UsersModule,
    AuthModule,
    CropsModule,
    MandisModule,
    MarketPricesModule,
    ProfitEngineModule,
    ListingsModule,
    OffersModule,
    NotificationsModule,
    PriceAlertsModule,
    WeatherModule,
    ReportsModule,
    TrustModule,
    InventoryModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
