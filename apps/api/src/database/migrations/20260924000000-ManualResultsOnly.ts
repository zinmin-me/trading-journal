import { MigrationInterface, QueryRunner } from 'typeorm';

export class ManualResultsOnly20260924000000 implements MigrationInterface {
  name = 'ManualResultsOnly20260924000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE trades
      SET
        net_pnl = CASE WHEN manual_net_pnl IS NOT NULL THEN manual_net_pnl ELSE net_pnl END,
        r_multiple = CASE WHEN manual_r_multiple IS NOT NULL THEN manual_r_multiple ELSE r_multiple END
      WHERE manual_net_pnl IS NOT NULL
         OR manual_r_multiple IS NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE trades
      SET
        net_pnl = CASE
          WHEN manual_net_pnl IS NOT NULL THEN manual_net_pnl - fees
          ELSE net_pnl
        END,
        r_multiple = CASE
          WHEN manual_r_multiple IS NOT NULL THEN manual_r_multiple
          WHEN manual_net_pnl IS NOT NULL AND risk_amount > 0 THEN (manual_net_pnl - fees) / risk_amount
          ELSE r_multiple
        END
      WHERE manual_net_pnl IS NOT NULL
         OR manual_r_multiple IS NOT NULL
    `);
  }
}
