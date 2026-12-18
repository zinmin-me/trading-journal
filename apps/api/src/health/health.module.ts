import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
@ApiTags('Health') @Controller('health')
export class HealthController { constructor(private data: DataSource) {} @Get() async check() { try { await this.data.query('SELECT 1'); return { status: 'ok', database: 'ready', timestamp: new Date().toISOString() }; } catch { throw new ServiceUnavailableException({ status: 'error', database: 'unavailable' }); } } }
@Module({ controllers: [HealthController] }) export class HealthModule {}
