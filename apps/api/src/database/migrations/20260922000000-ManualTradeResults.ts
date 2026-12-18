import type {MigrationInterface, QueryRunner} from 'typeorm';

export class ManualTradeResults20260922000000 implements MigrationInterface {
  name = 'ManualTradeResults20260922000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE trades
      ADD COLUMN manual_net_pnl numeric(28,8),
      ADD COLUMN manual_r_multiple numeric(18,8),
      ADD COLUMN outcome varchar(12),
      ADD CONSTRAINT ck_trade_outcome CHECK (outcome IS NULL OR outcome IN ('WIN', 'LOSS', 'BREAK_EVEN'))
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE trades
      DROP CONSTRAINT ck_trade_outcome,
      DROP COLUMN outcome,
      DROP COLUMN manual_r_multiple,
      DROP COLUMN manual_net_pnl
    `);
  }
}
