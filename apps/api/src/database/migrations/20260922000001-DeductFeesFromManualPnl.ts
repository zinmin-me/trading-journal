import type {MigrationInterface, QueryRunner} from 'typeorm';

export class DeductFeesFromManualPnl20260922000001 implements MigrationInterface {
  name = 'DeductFeesFromManualPnl20260922000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE trades
      SET
        net_pnl = manual_net_pnl - fees,
        r_multiple = CASE
          WHEN manual_r_multiple IS NOT NULL THEN manual_r_multiple
          WHEN risk_amount > 0 THEN (manual_net_pnl - fees) / risk_amount
          ELSE NULL
        END
      WHERE manual_net_pnl IS NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE trades
      SET
        net_pnl = manual_net_pnl,
        r_multiple = CASE
          WHEN manual_r_multiple IS NOT NULL THEN manual_r_multiple
          WHEN risk_amount > 0 THEN manual_net_pnl / risk_amount
          ELSE NULL
        END
      WHERE manual_net_pnl IS NOT NULL
    `);
  }
}
