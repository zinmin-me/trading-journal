import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema20260918000000 implements MigrationInterface {
  name = 'InitialSchema20260918000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);
    await queryRunner.query(`CREATE TYPE account_status AS ENUM ('ACTIVE','ARCHIVED')`);
    await queryRunner.query(`CREATE TYPE trade_direction AS ENUM ('LONG','SHORT')`);
    await queryRunner.query(`CREATE TYPE trade_status AS ENUM ('OPEN','CLOSED','CANCELLED')`);
    await queryRunner.query(`CREATE TYPE execution_type AS ENUM ('ENTRY','EXIT','PARTIAL_EXIT','SCALE_IN')`);
    await queryRunner.query(`CREATE TYPE attachment_type AS ENUM ('PRE_TRADE','ENTRY','MANAGEMENT','EXIT','POST_TRADE','OTHER')`);
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email varchar(320) NOT NULL,
        password_hash varchar NOT NULL, display_name varchar(100) NOT NULL,
        timezone varchar(100) NOT NULL DEFAULT 'UTC', base_currency varchar(3) NOT NULL DEFAULT 'USD',
        default_account_id uuid, default_risk_percent numeric(28,8), default_session varchar(80),
        appearance varchar(12) NOT NULL DEFAULT 'dark', created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT uq_users_email UNIQUE(email),
        CONSTRAINT ck_user_appearance CHECK (appearance IN ('dark','light','system'))
      )`);
    await queryRunner.query(`
      CREATE TABLE refresh_sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash varchar NOT NULL, expires_at timestamptz NOT NULL, revoked_at timestamptz,
        replaced_by_id uuid, user_agent varchar(500), ip_address varchar(64), created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`CREATE INDEX idx_refresh_sessions_user ON refresh_sessions(user_id)`);
    await queryRunner.query(`
      CREATE TABLE trading_accounts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name varchar(100) NOT NULL, broker varchar(100), account_type varchar(50) NOT NULL,
        currency varchar(3) NOT NULL, starting_balance numeric(28,8) NOT NULL,
        status account_status NOT NULL DEFAULT 'ACTIVE', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_accounts_user_name UNIQUE(user_id,name), CONSTRAINT ck_account_balance CHECK(starting_balance >= 0)
      )`);
    await queryRunner.query(`CREATE INDEX idx_accounts_user_status ON trading_accounts(user_id,status)`);
    await queryRunner.query(`ALTER TABLE users ADD CONSTRAINT fk_users_default_account FOREIGN KEY(default_account_id) REFERENCES trading_accounts(id) ON DELETE SET NULL`);
    await queryRunner.query(`
      CREATE TABLE strategies (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name varchar(100) NOT NULL, description text, rules text, active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_strategies_user_name UNIQUE(user_id,name)
      )`);
    await queryRunner.query(`
      CREATE TABLE setups (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        strategy_id uuid REFERENCES strategies(id) ON DELETE SET NULL, name varchar(100) NOT NULL,
        description text, entry_criteria text, invalidation_criteria text, management_rules text,
        active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_setups_user_name UNIQUE(user_id,name)
      )`);
    await queryRunner.query(`
      CREATE TABLE tags (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name varchar(40) NOT NULL, color varchar(7) NOT NULL DEFAULT '#8b9bab', created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_tags_user_name UNIQUE(user_id,name), CONSTRAINT ck_tag_color CHECK(color ~ '^#[0-9A-Fa-f]{6}$')
      )`);
    await queryRunner.query(`
      CREATE TABLE trades (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        account_id uuid NOT NULL REFERENCES trading_accounts(id) ON DELETE RESTRICT, symbol varchar(40) NOT NULL,
        asset_class varchar(40) NOT NULL, direction trade_direction NOT NULL, status trade_status NOT NULL DEFAULT 'OPEN',
        opened_at timestamptz NOT NULL, closed_at timestamptz, entry_price numeric(28,8), exit_price numeric(28,8),
        stop_loss numeric(28,8), take_profit numeric(28,8), quantity numeric(28,8), gross_pnl numeric(28,8),
        manual_fees numeric(28,8) NOT NULL DEFAULT 0, fees numeric(28,8) NOT NULL DEFAULT 0, net_pnl numeric(28,8),
        risk_amount numeric(28,8), risk_percent numeric(14,6), r_multiple numeric(18,8),
        strategy_id uuid REFERENCES strategies(id) ON DELETE SET NULL, setup_id uuid REFERENCES setups(id) ON DELETE SET NULL,
        session varchar(80), confidence_score smallint, execution_score smallint, discipline_score smallint,
        entry_reason text, exit_reason text, trade_thesis text, notes text, import_fingerprint varchar(64),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_trades_import UNIQUE(user_id,account_id,import_fingerprint),
        CONSTRAINT ck_trade_closed_dates CHECK(status <> 'CLOSED' OR closed_at IS NOT NULL),
        CONSTRAINT ck_trade_scores CHECK((confidence_score IS NULL OR confidence_score BETWEEN 1 AND 5) AND (execution_score IS NULL OR execution_score BETWEEN 1 AND 5) AND (discipline_score IS NULL OR discipline_score BETWEEN 1 AND 5))
      )`);
    await queryRunner.query(`CREATE INDEX idx_trades_user_opened ON trades(user_id,opened_at DESC)`);
    await queryRunner.query(`CREATE INDEX idx_trades_user_account ON trades(user_id,account_id)`);
    await queryRunner.query(`CREATE INDEX idx_trades_user_strategy ON trades(user_id,strategy_id)`);
    await queryRunner.query(`
      CREATE TABLE trade_executions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), trade_id uuid NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, type execution_type NOT NULL,
        price numeric(28,8) NOT NULL, quantity numeric(28,8) NOT NULL, fee numeric(28,8) NOT NULL DEFAULT 0,
        executed_at timestamptz NOT NULL, notes text, created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_execution_values CHECK(price >= 0 AND quantity > 0 AND fee >= 0)
      )`);
    await queryRunner.query(`CREATE INDEX idx_executions_trade_time ON trade_executions(trade_id,executed_at)`);
    await queryRunner.query(`
      CREATE TABLE trade_tags (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), trade_id uuid NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
        tag_id uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT uq_trade_tags UNIQUE(trade_id,tag_id)
      )`);
    await queryRunner.query(`
      CREATE TABLE trade_attachments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        trade_id uuid NOT NULL REFERENCES trades(id) ON DELETE CASCADE, object_key varchar(1024) NOT NULL,
        original_filename varchar(255) NOT NULL, mime_type varchar(100) NOT NULL, file_size integer NOT NULL,
        attachment_type attachment_type NOT NULL DEFAULT 'OTHER', timeframe varchar(30), caption text,
        created_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT uq_attachment_object_key UNIQUE(object_key),
        CONSTRAINT ck_attachment_size CHECK(file_size > 0 AND file_size <= 10485760)
      )`);
    await queryRunner.query(`CREATE INDEX idx_attachments_trade ON trade_attachments(user_id,trade_id)`);
    await queryRunner.query(`
      CREATE TABLE journal_entries (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date date NOT NULL, title varchar(200) NOT NULL DEFAULT '', content text, market_context text, bias text,
        important_levels text, plan text, setups_to_watch text, risk_limits text, review text,
        what_went_well text, what_went_wrong text, mistakes text, lessons text, emotion varchar(100),
        discipline smallint, focus smallint, rating smallint, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_journal_user_date UNIQUE(user_id,date),
        CONSTRAINT ck_journal_scores CHECK((discipline IS NULL OR discipline BETWEEN 1 AND 5) AND (focus IS NULL OR focus BETWEEN 1 AND 5) AND (rating IS NULL OR rating BETWEEN 1 AND 5))
      )`);
    await queryRunner.query(`
      CREATE TABLE psychology_entries (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        trade_id uuid UNIQUE REFERENCES trades(id) ON DELETE CASCADE, journal_entry_id uuid REFERENCES journal_entries(id) ON DELETE CASCADE,
        emotion varchar(100), confidence smallint, discipline smallint, stress smallint, focus smallint, notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_psychology_parent CHECK(trade_id IS NOT NULL OR journal_entry_id IS NOT NULL),
        CONSTRAINT ck_psychology_scores CHECK((confidence IS NULL OR confidence BETWEEN 1 AND 5) AND (discipline IS NULL OR discipline BETWEEN 1 AND 5) AND (stress IS NULL OR stress BETWEEN 1 AND 5) AND (focus IS NULL OR focus BETWEEN 1 AND 5))
      )`);
    await queryRunner.query(`CREATE INDEX idx_psychology_user ON psychology_entries(user_id)`);
    await queryRunner.query(`
      CREATE TABLE trade_reviews (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), trade_id uuid NOT NULL UNIQUE REFERENCES trades(id) ON DELETE CASCADE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, what_went_well text, what_went_wrong text,
        mistakes text, lessons text, followed_plan boolean, rating smallint,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_review_rating CHECK(rating IS NULL OR rating BETWEEN 1 AND 5)
      )`);
    await queryRunner.query(`
      CREATE TABLE import_jobs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        account_id uuid NOT NULL REFERENCES trading_accounts(id) ON DELETE CASCADE, adapter varchar(40) NOT NULL DEFAULT 'GENERIC_CSV',
        status varchar(30) NOT NULL DEFAULT 'COMPLETED', total_rows integer NOT NULL DEFAULT 0,
        imported_rows integer NOT NULL DEFAULT 0, duplicate_rows integer NOT NULL DEFAULT 0,
        errors jsonb NOT NULL DEFAULT '[]'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`CREATE INDEX idx_import_jobs_user ON import_jobs(user_id,created_at DESC)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['import_jobs','trade_reviews','psychology_entries','journal_entries','trade_attachments','trade_tags','trade_executions','trades','tags','setups','strategies']) await queryRunner.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
    await queryRunner.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS fk_users_default_account`);
    for (const table of ['trading_accounts','refresh_sessions','users']) await queryRunner.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
    for (const type of ['attachment_type','execution_type','trade_status','trade_direction','account_status']) await queryRunner.query(`DROP TYPE IF EXISTS ${type}`);
  }
}
