import { MigrationInterface, QueryRunner } from 'typeorm';

export class DeductFeesFromRequiredManualPnl20260924000001 implements MigrationInterface {
  name = 'DeductFeesFromRequiredManualPnl20260924000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE trades
      SET net_pnl = manual_net_pnl - fees
      WHERE manual_net_pnl IS NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE trades
      SET net_pnl = manual_net_pnl
      WHERE manual_net_pnl IS NOT NULL
    `);
  }
}
