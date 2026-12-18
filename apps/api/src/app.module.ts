import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from './accounts/accounts.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { AuthModule } from './auth/auth.module';
import { databaseOptions } from './database/data-source';
import { HealthModule } from './health/health.module';
import { ImportsModule } from './imports/imports.module';
import { JournalModule } from './journal/journal.module';
import { PsychologyModule } from './psychology/psychology.module';
import { SetupsModule } from './setups/setups.module';
import { StorageModule } from './storage/storage.module';
import { StrategiesModule } from './strategies/strategies.module';
import { TagsModule } from './tags/tags.module';
import { TradesModule } from './trades/trades.controller';
import { UsersModule } from './users/users.module';

function environment() {
  const production = process.env.NODE_ENV === 'production';
  if (production && (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.length < 32)) throw new Error('JWT_ACCESS_SECRET must be at least 32 characters in production');
  return {
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? '',
    JWT_ACCESS_TTL: process.env.JWT_ACCESS_TTL ?? '15m',
    JWT_REFRESH_TTL_MS: process.env.JWT_REFRESH_TTL_MS ?? String(30 * 24 * 60 * 60 * 1000),
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID ?? '',
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME ?? 'trading-journal',
    R2_ENDPOINT: process.env.R2_ENDPOINT ?? '',
  };
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env.local', '.env.local', '../../.env'], load: [environment] }),
    TypeOrmModule.forRoot(databaseOptions),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    StorageModule, AuthModule, UsersModule, AccountsModule, TradesModule, StrategiesModule, SetupsModule, TagsModule,
    JournalModule, PsychologyModule, AnalyticsModule, ImportsModule, HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
