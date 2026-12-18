import { Controller, Get, Injectable, Module, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../common/auth';
import { PsychologyEntry, Setup, Strategy, Trade, TradingAccount, User } from '../database/entities';
import { calculateMetrics, grouped, type MetricTrade } from './analytics.engine';

type Filters = {
  account?: string;
  from?: string;
  to?: string;
  symbol?: string;
  asset?: string;
  strategy?: string;
  setup?: string;
  session?: string;
  direction?: string;
};

function dateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day') };
}

function isoWeek(date: Date, timeZone: string) {
  const parts = dateParts(date, timeZone);
  const current = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const day = (current.getUTCDay() + 6) % 7;
  current.setUTCDate(current.getUTCDate() - day + 3);
  const weekYear = current.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(weekYear, 0, 4));
  const firstDay = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDay + 3);
  const week = 1 + Math.round((current.getTime() - firstThursday.getTime()) / 604800000);
  return `${weekYear}-W${String(week).padStart(2, '0')}`;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Trade) private trades: Repository<Trade>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(TradingAccount) private accounts: Repository<TradingAccount>,
    @InjectRepository(Strategy) private strategies: Repository<Strategy>,
    @InjectRepository(Setup) private setups: Repository<Setup>,
    @InjectRepository(PsychologyEntry) private psych: Repository<PsychologyEntry>,
  ) {}

  async filtered(user_id: string, filters: Filters) {
    const query = this.trades.createQueryBuilder('t').where('t.user_id=:user_id', { user_id });
    if (filters.account) query.andWhere('t.account_id=:account', { account: filters.account });
    if (filters.from) query.andWhere('t.opened_at>=:from', { from: filters.from });
    if (filters.to) query.andWhere("t.opened_at<(:to::date + interval '1 day')", { to: filters.to });
    if (filters.symbol) query.andWhere('t.symbol ILIKE :symbol', { symbol: `%${filters.symbol}%` });
    if (filters.asset) query.andWhere('t.asset_class=:asset', { asset: filters.asset });
    if (filters.strategy) query.andWhere('t.strategy_id=:strategy', { strategy: filters.strategy });
    if (filters.setup) query.andWhere('t.setup_id=:setup', { setup: filters.setup });
    if (filters.session) query.andWhere('t.session=:session', { session: filters.session });
    if (filters.direction) query.andWhere('t.direction=:direction', { direction: filters.direction });
    return query.orderBy('t.closed_at', 'ASC').getMany();
  }

  async overview(user_id: string, filters: Filters) {
    return calculateMetrics((await this.filtered(user_id, filters)) as MetricTrade[]);
  }

  async breakdown(user_id: string, filters: Filters, kind: string) {
    const trades = (await this.filtered(user_id, filters)) as MetricTrade[];
    const [user, accounts, strategies, setups] = await Promise.all([
      this.users.findOneByOrFail({ id: user_id }),
      this.accounts.find({ where: { user_id } }),
      this.strategies.find({ where: { user_id } }),
      this.setups.find({ where: { user_id } }),
    ]);
    const names = (rows: { id: string; name: string }[]) => new Map(rows.map((row) => [row.id, row.name]));
    const accountNames = names(accounts);
    const strategyNames = names(strategies);
    const setupNames = names(setups);
    const key = (trade: MetricTrade) => {
      const date = trade.opened_at;
      switch (kind) {
        case 'account': return accountNames.get(String(trade.account_id)) ?? 'Unassigned';
        case 'instrument': return String(trade.symbol);
        case 'asset-class': return String(trade.asset_class);
        case 'direction': return String(trade.direction);
        case 'strategies': return strategyNames.get(String(trade.strategy_id)) ?? 'Unassigned';
        case 'setups': return setupNames.get(String(trade.setup_id)) ?? 'Unassigned';
        case 'sessions': return String(trade.session ?? 'Unassigned');
        case 'day-of-week': return new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: user.timezone }).format(date);
        case 'hour': return new Intl.DateTimeFormat('en', { hour: '2-digit', hourCycle: 'h23', timeZone: user.timezone }).format(date);
        case 'week': return isoWeek(date, user.timezone);
        case 'month': return new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', timeZone: user.timezone }).format(date);
        case 'year': return new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: user.timezone }).format(date);
        default: return 'All';
      }
    };
    return grouped(trades, key);
  }

  async psychology(user_id: string, filters: Filters) {
    const trades = await this.filtered(user_id, filters);
    const ids = trades.map((trade) => trade.id);
    const entries = ids.length
      ? await this.psych.createQueryBuilder('p').where('p.user_id=:user_id', { user_id }).andWhere('p.trade_id IN (:...ids)', { ids }).getMany()
      : [];
    const byId = new Map(trades.map((trade) => [trade.id, trade]));
    const group = (field: keyof PsychologyEntry) => grouped(
      entries.filter((entry) => entry[field] != null).map((entry) => byId.get(entry.trade_id!)!).filter(Boolean) as MetricTrade[],
      (trade) => {
        const entry = entries.find((item) => item.trade_id === trade.id);
        return String(entry?.[field] ?? 'Unrated');
      },
    );
    return {
      emotion: group('emotion'),
      confidence: group('confidence'),
      discipline: group('discipline'),
      stress: group('stress'),
      focus: group('focus'),
      notice: 'Descriptive associations only; small samples do not establish causation.',
    };
  }
}

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private service: AnalyticsService) {}
  @Get('overview') overview(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.overview(user.id, query); }
  @Get('performance') performance(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.overview(user.id, query); }
  @Get('risk') risk(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.overview(user.id, query); }
  @Get('psychology') psychology(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.psychology(user.id, query); }
  @Get('strategies') strategies(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.breakdown(user.id, query, 'strategies'); }
  @Get('setups') setups(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.breakdown(user.id, query, 'setups'); }
  @Get('sessions') sessions(@CurrentUser() user: AuthUser, @Query() query: Filters) { return this.service.breakdown(user.id, query, 'sessions'); }
  @Get('breakdown') breakdown(@CurrentUser() user: AuthUser, @Query() query: Filters & { by?: string }) { return this.service.breakdown(user.id, query, query.by ?? 'instrument'); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Trade, User, TradingAccount, Strategy, Setup, PsychologyEntry])],
  providers: [AnalyticsService],
  controllers: [AnalyticsController],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
