import 'reflect-metadata';
import { config } from 'dotenv';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { ENTITIES } from './entities';

config({ path: join(process.cwd(), '../../.env.local') });
config({ path: join(process.cwd(), '.env.local') });

export const databaseOptions = {
  type: 'postgres' as const,
  host: process.env.DATABASE_HOST ?? '127.0.0.1',
  port: Number(process.env.DATABASE_PORT ?? 55433),
  username: process.env.DATABASE_USER ?? 'trading_journal',
  password: process.env.DATABASE_PASSWORD ?? '',
  database: process.env.DATABASE_NAME ?? 'trading_journal',
  entities: ENTITIES,
  synchronize: false,
  migrationsRun: false,
  logging: process.env.DATABASE_LOGGING === 'true',
};

const dataSource = new DataSource({
  ...databaseOptions,
  migrations: [join(__dirname, 'migrations/*{.ts,.js}')],
});

export default dataSource;
