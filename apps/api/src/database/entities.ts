import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { AccountStatus,AttachmentType,Direction,ExecutionType,TradeOutcome,TradeStatus } from './enums';
export { AccountStatus,AttachmentType,Direction,ExecutionType,TradeOutcome,TradeStatus } from './enums';

export const numeric = { type: 'numeric' as const, precision: 28, scale: 8 };

@Entity('users')
@Unique('uq_users_email', ['email'])
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ length: 320 }) email: string;
  @Column({ name: 'password_hash', select: false }) passwordHash: string;
  @Column({ name: 'display_name', length: 100 }) display_name: string;
  @Column({ length: 100, default: 'UTC' }) timezone: string;
  @Column({ name: 'base_currency', length: 3, default: 'USD' }) default_currency: string;
  @Column({ name: 'default_account_id', type: 'uuid', nullable: true }) default_account_id: string | null;
  @Column({ name: 'default_risk_percent', ...numeric, nullable: true }) default_risk_percent: string | null;
  @Column({ name: 'default_session', type: 'varchar', length: 80, nullable: true }) default_session: string | null;
  @Column({ length: 12, default: 'dark' }) appearance: 'dark' | 'light' | 'system';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
}

@Entity('refresh_sessions')
@Index('idx_refresh_sessions_user', ['user_id'])
export class RefreshSession {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ name: 'token_hash' }) tokenHash: string;
  @Column({ name: 'expires_at', type: 'timestamptz' }) expiresAt: Date;
  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true }) revokedAt: Date | null;
  @Column({ name: 'replaced_by_id', type: 'uuid', nullable: true }) replacedById: string | null;
  @Column({ name: 'user_agent', type: 'varchar', length: 500, nullable: true }) userAgent: string | null;
  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true }) ipAddress: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}

@Entity('trading_accounts')
@Unique('uq_accounts_user_name', ['user_id', 'name'])
@Index('idx_accounts_user_status', ['user_id', 'status'])
export class TradingAccount {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ length: 100 }) name: string;
  @Column({ type: 'varchar', length: 100, nullable: true }) broker: string | null;
  @Column({ length: 50 }) account_type: string;
  @Column({ length: 3 }) currency: string;
  @Column(numeric) starting_balance: string;
  @Column({ type: 'enum', enum: AccountStatus, default: AccountStatus.ACTIVE }) status: AccountStatus;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
}

@Entity('strategies')
@Unique('uq_strategies_user_name', ['user_id', 'name'])
export class Strategy {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ length: 100 }) name: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'text', nullable: true }) rules: string | null;
  @Column({ default: true }) active: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
}

@Entity('setups')
@Unique('uq_setups_user_name', ['user_id', 'name'])
export class Setup {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ type: 'uuid', nullable: true }) strategy_id: string | null;
  @ManyToOne(() => Strategy, { nullable: true, onDelete: 'SET NULL' }) @JoinColumn({ name: 'strategy_id' }) strategy: Strategy | null;
  @Column({ length: 100 }) name: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'text', nullable: true }) entry_criteria: string | null;
  @Column({ type: 'text', nullable: true }) invalidation_criteria: string | null;
  @Column({ type: 'text', nullable: true }) management_rules: string | null;
  @Column({ default: true }) active: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
}

@Entity('tags')
@Unique('uq_tags_user_name', ['user_id', 'name'])
export class Tag {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ length: 40 }) name: string;
  @Column({ length: 7, default: '#8b9bab' }) color: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
}

@Entity('trades')
@Index('idx_trades_user_opened', ['user_id', 'opened_at'])
@Index('idx_trades_user_account', ['user_id', 'account_id'])
@Index('idx_trades_user_strategy', ['user_id', 'strategy_id'])
@Unique('uq_trades_import', ['user_id', 'account_id', 'import_fingerprint'])
@Check('ck_trade_closed_dates', `status <> 'CLOSED' OR closed_at IS NOT NULL`)
export class Trade {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ type: 'uuid' }) account_id: string;
  @ManyToOne(() => TradingAccount, { onDelete: 'RESTRICT' }) @JoinColumn({ name: 'account_id' }) account: TradingAccount;
  @Column({ length: 40 }) symbol: string;
  @Column({ length: 40 }) asset_class: string;
  @Column({ type: 'enum', enum: Direction }) direction: Direction;
  @Column({ type: 'enum', enum: TradeStatus, default: TradeStatus.OPEN }) status: TradeStatus;
  @Column({ type: 'timestamptz' }) opened_at: Date;
  @Column({ type: 'timestamptz', nullable: true }) closed_at: Date | null;
  @Column({ ...numeric, nullable: true }) entry_price: string | null;
  @Column({ ...numeric, nullable: true }) exit_price: string | null;
  @Column({ ...numeric, nullable: true }) stop_loss: string | null;
  @Column({ ...numeric, nullable: true }) take_profit: string | null;
  @Column({ ...numeric, nullable: true }) quantity: string | null;
  @Column({ ...numeric, nullable: true }) gross_pnl: string | null;
  @Column({ ...numeric, default: '0' }) manual_fees: string;
  @Column({ ...numeric, default: '0' }) fees: string;
  @Column({ ...numeric, nullable: true }) net_pnl: string | null;
  @Column({ ...numeric, nullable: true }) manual_net_pnl: string | null;
  @Column({ ...numeric, nullable: true }) risk_amount: string | null;
  @Column({ type: 'numeric', precision: 14, scale: 6, nullable: true }) risk_percent: string | null;
  @Column({ type: 'numeric', precision: 18, scale: 8, nullable: true }) r_multiple: string | null;
  @Column({ type: 'numeric', precision: 18, scale: 8, nullable: true }) manual_r_multiple: string | null;
  @Column({ type: 'varchar', length: 12, nullable: true }) outcome: TradeOutcome | null;
  @Column({ type: 'uuid', nullable: true }) strategy_id: string | null;
  @ManyToOne(() => Strategy, { nullable: true, onDelete: 'SET NULL' }) @JoinColumn({ name: 'strategy_id' }) strategy: Strategy | null;
  @Column({ type: 'uuid', nullable: true }) setup_id: string | null;
  @ManyToOne(() => Setup, { nullable: true, onDelete: 'SET NULL' }) @JoinColumn({ name: 'setup_id' }) setup: Setup | null;
  @Column({ type: 'varchar', length: 80, nullable: true }) session: string | null;
  @Column({ type: 'smallint', nullable: true }) confidence_score: number | null;
  @Column({ type: 'smallint', nullable: true }) execution_score: number | null;
  @Column({ type: 'smallint', nullable: true }) discipline_score: number | null;
  @Column({ type: 'text', nullable: true }) entry_reason: string | null;
  @Column({ type: 'text', nullable: true }) exit_reason: string | null;
  @Column({ type: 'text', nullable: true }) trade_thesis: string | null;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @Column({ type: 'varchar', length: 64, nullable: true }) import_fingerprint: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
  @OneToMany(() => TradeExecution, (execution) => execution.trade) executions: TradeExecution[];
}

@Entity('trade_executions')
@Index('idx_executions_trade_time', ['trade_id', 'executed_at'])
export class TradeExecution {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) trade_id: string;
  @ManyToOne(() => Trade, (trade) => trade.executions, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'trade_id' }) trade: Trade;
  @Column({ type: 'uuid' }) user_id: string;
  @Column({ type: 'enum', enum: ExecutionType }) type: ExecutionType;
  @Column(numeric) price: string;
  @Column(numeric) quantity: string;
  @Column({ ...numeric, default: '0' }) fee: string;
  @Column({ type: 'timestamptz' }) executed_at: Date;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
}

@Entity('trade_tags')
@Unique('uq_trade_tags', ['trade_id', 'tag_id'])
export class TradeTag {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) trade_id: string;
  @ManyToOne(() => Trade, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'trade_id' }) trade: Trade;
  @Column({ type: 'uuid' }) tag_id: string;
  @ManyToOne(() => Tag, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'tag_id' }) tag: Tag;
  @Column({ type: 'uuid' }) user_id: string;
}

@Entity('trade_attachments')
@Index('idx_attachments_trade', ['user_id', 'trade_id'])
@Unique('uq_attachment_object_key', ['object_key'])
export class TradeAttachment {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @Column({ type: 'uuid' }) trade_id: string;
  @ManyToOne(() => Trade, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'trade_id' }) trade: Trade;
  @Column({ name: 'object_key', length: 1024 }) object_key: string;
  @Column({ name: 'original_filename', length: 255 }) original_filename: string;
  @Column({ name: 'mime_type', length: 100 }) mime_type: string;
  @Column({ name: 'file_size', type: 'integer' }) file_size: number;
  @Column({ type: 'enum', enum: AttachmentType, default: AttachmentType.OTHER }) attachment_type: AttachmentType;
  @Column({ type: 'varchar', length: 30, nullable: true }) timeframe: string | null;
  @Column({ type: 'text', nullable: true }) caption: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
}

@Entity('journal_entries')
@Unique('uq_journal_user_date', ['user_id', 'date'])
export class JournalEntry {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user: User;
  @Column({ type: 'date' }) date: string;
  @Column({ length: 200, default: '' }) title: string;
  @Column({ type: 'text', nullable: true }) content: string | null;
  @Column({ type: 'text', nullable: true }) market_context: string | null;
  @Column({ type: 'text', nullable: true }) bias: string | null;
  @Column({ type: 'text', nullable: true }) important_levels: string | null;
  @Column({ type: 'text', nullable: true }) plan: string | null;
  @Column({ type: 'text', nullable: true }) setups_to_watch: string | null;
  @Column({ type: 'text', nullable: true }) risk_limits: string | null;
  @Column({ type: 'text', nullable: true }) review: string | null;
  @Column({ type: 'text', nullable: true }) what_went_well: string | null;
  @Column({ type: 'text', nullable: true }) what_went_wrong: string | null;
  @Column({ type: 'text', nullable: true }) mistakes: string | null;
  @Column({ type: 'text', nullable: true }) lessons: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) emotion: string | null;
  @Column({ type: 'smallint', nullable: true }) discipline: number | null;
  @Column({ type: 'smallint', nullable: true }) focus: number | null;
  @Column({ type: 'smallint', nullable: true }) rating: number | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
}

@Entity('psychology_entries')
@Index('idx_psychology_user', ['user_id'])
export class PsychologyEntry {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @Column({ type: 'uuid', nullable: true, unique: true }) trade_id: string | null;
  @ManyToOne(() => Trade, { nullable: true, onDelete: 'CASCADE' }) @JoinColumn({ name: 'trade_id' }) trade: Trade | null;
  @Column({ type: 'uuid', nullable: true }) journal_entry_id: string | null;
  @ManyToOne(() => JournalEntry, { nullable: true, onDelete: 'CASCADE' }) @JoinColumn({ name: 'journal_entry_id' }) journalEntry: JournalEntry | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) emotion: string | null;
  @Column({ type: 'smallint', nullable: true }) confidence: number | null;
  @Column({ type: 'smallint', nullable: true }) discipline: number | null;
  @Column({ type: 'smallint', nullable: true }) stress: number | null;
  @Column({ type: 'smallint', nullable: true }) focus: number | null;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
}

@Entity('trade_reviews')
export class TradeReview {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', unique: true }) trade_id: string;
  @ManyToOne(() => Trade, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'trade_id' }) trade: Trade;
  @Column({ type: 'uuid' }) user_id: string;
  @Column({ type: 'text', nullable: true }) what_went_well: string | null;
  @Column({ type: 'text', nullable: true }) what_went_wrong: string | null;
  @Column({ type: 'text', nullable: true }) mistakes: string | null;
  @Column({ type: 'text', nullable: true }) lessons: string | null;
  @Column({ type: 'boolean', nullable: true }) followed_plan: boolean | null;
  @Column({ type: 'smallint', nullable: true }) rating: number | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updated_at: Date;
}

@Entity('import_jobs')
@Index('idx_import_jobs_user', ['user_id', 'created_at'])
export class ImportJob {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) user_id: string;
  @Column({ type: 'uuid' }) account_id: string;
  @Column({ length: 40, default: 'GENERIC_CSV' }) adapter: string;
  @Column({ length: 30, default: 'COMPLETED' }) status: string;
  @Column({ type: 'integer', default: 0 }) total_rows: number;
  @Column({ type: 'integer', default: 0 }) imported_rows: number;
  @Column({ type: 'integer', default: 0 }) duplicate_rows: number;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) errors: { row: number; message: string }[];
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) created_at: Date;
}

export const ENTITIES = [User, RefreshSession, TradingAccount, Strategy, Setup, Tag, Trade, TradeExecution, TradeTag, TradeAttachment, JournalEntry, PsychologyEntry, TradeReview, ImportJob];
