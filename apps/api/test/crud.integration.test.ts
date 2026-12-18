import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';

const base = process.env.API_TEST_URL ?? 'http://127.0.0.1:3001/api';
const email = `crud-${Date.now()}-${crypto.randomUUID()}@example.test`;
type Session = { accessToken: string; cookie: string };

async function request(path: string, init: RequestInit = {}, session?: Session) {
  const headers = new Headers(init.headers);
  if (session?.accessToken) headers.set('Authorization', `Bearer ${session.accessToken}`);
  if (session?.cookie) headers.set('Cookie', session.cookie);
  const response = await fetch(`${base}${path}`, { ...init, headers });
  const type = response.headers.get('content-type') ?? '';
  const body = response.status === 204 ? null : type.includes('json') ? await response.json() : await response.text();
  return { response, body };
}

function json(path: string, method: string, body: unknown, session?: Session) {
  return request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, session);
}

afterAll(async () => {
  const pool = new Pool({
    host: process.env.DATABASE_HOST ?? '127.0.0.1',
    port: Number(process.env.DATABASE_PORT ?? 55433),
    user: process.env.DATABASE_USER ?? 'trading_journal',
    password: process.env.DATABASE_PASSWORD ?? 'trading_journal_dev',
    database: process.env.DATABASE_NAME ?? 'trading_journal',
  });
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await pool.end();
});

describe('persistent CRUD and OpenAPI', () => {
  it('documents, persists, updates, analyzes, and deletes every primary workflow', async () => {
    const docs = await request('/docs-json');
    expect(docs.response.status).toBe(200);
    expect(docs.body).toMatchObject({
      openapi: '3.0.0',
      paths: {
        '/api/auth/login': expect.any(Object),
        '/api/accounts': expect.any(Object),
        '/api/trades': expect.any(Object),
        '/api/analytics/overview': expect.any(Object),
        '/api/imports': expect.any(Object),
      },
    });

    const registered = await json('/auth/register', 'POST', { email, password: 'Correct-Horse-42!', displayName: 'CRUD Trader' });
    expect(registered.response.status).toBe(201);
    const cookie = registered.response.headers.get('set-cookie')?.match(/tj_refresh=([^;]+)/)?.[0];
    expect(cookie).toBeTruthy();
    const session = { accessToken: (registered.body as { accessToken: string }).accessToken, cookie: cookie! };

    const account = (await json('/accounts', 'POST', { name: 'Workflow Account', broker: 'Test', account_type: 'Personal', currency: 'usd', starting_balance: '12000', status: 'ACTIVE' }, session)).body as { id: string };
    const updatedAccount = await json(`/accounts/${account.id}`, 'PUT', { name: 'Workflow Account Updated', broker: 'Test', account_type: 'Personal', currency: 'USD', starting_balance: '12500', status: 'ACTIVE' }, session);
    expect(updatedAccount.body).toMatchObject({ id: account.id, name: 'Workflow Account Updated', starting_balance: '12500.00000000' });
    expect((await request(`/accounts/${account.id}`, {}, session)).body).toMatchObject({ name: 'Workflow Account Updated' });

    const profile = await json('/users/me', 'PUT', { display_name: 'CRUD Trader Updated', timezone: 'America/New_York', default_currency: 'USD', default_account_id: account.id, default_risk_percent: '0.75', default_session: 'New York AM', appearance: 'light' }, session);
    expect(profile.body).toMatchObject({ display_name: 'CRUD Trader Updated', default_account_id: account.id, appearance: 'light' });

    const strategy = (await json('/strategies', 'POST', { name: 'Workflow Strategy', description: 'Initial', rules: 'Wait', active: true }, session)).body as { id: string };
    expect((await json(`/strategies/${strategy.id}`, 'PUT', { name: 'Workflow Strategy Updated', description: 'Updated', rules: 'Confirm', active: true }, session)).body).toMatchObject({ name: 'Workflow Strategy Updated' });
    const setup = (await json('/setups', 'POST', { name: 'Workflow Setup', strategy_id: strategy.id, description: 'Initial', entry_criteria: 'Break', invalidation_criteria: 'Reclaim', management_rules: 'Trail', active: true }, session)).body as { id: string };
    expect((await json(`/setups/${setup.id}`, 'PUT', { name: 'Workflow Setup Updated', strategy_id: strategy.id, description: 'Updated', entry_criteria: 'Break and hold', invalidation_criteria: 'Reclaim', management_rules: 'Trail', active: true }, session)).body).toMatchObject({ name: 'Workflow Setup Updated' });

    const journal = (await json('/journal', 'POST', { date: '2027-01-01', title: 'Workflow Journal' }, session)).body as { id: string };
    expect((await json(`/journal/${journal.id}`, 'PUT', { date: '2027-01-01', title: 'Workflow Journal Updated', lessons: 'Persist changes' }, session)).body).toMatchObject({ title: 'Workflow Journal Updated', lessons: 'Persist changes' });
    expect((await request(`/journal/${journal.id}`, {}, session)).body).toMatchObject({ title: 'Workflow Journal Updated' });

    const baseTrade = {
      account_id: account.id,
      asset_class: 'Futures',
      direction: 'LONG',
      status: 'CLOSED',
      closed_at: '2027-01-01T16:00:00.000Z',
      entry_price: '100',
      exit_price: '105',
      quantity: '2',
      fees: '1',
      stop_loss: '98',
      take_profit: '108',
      risk_amount: '4',
      risk_percent: '0.75',
      manual_net_pnl: '10',
      manual_r_multiple: '2.25',
      outcome: 'WIN',
      strategy_id: strategy.id,
      setup_id: setup.id,
      session: 'New York AM',
      confidence_score: 4,
      execution_score: 5,
      discipline_score: 5,
      entry_reason: 'Confirmed break',
      exit_reason: 'Target',
      trade_thesis: 'Workflow verification',
      notes: 'Created',
      tag_ids: [],
    };
    const firstTrade = (await json('/trades', 'POST', { ...baseTrade, symbol: 'ES', opened_at: '2026-12-31T15:00:00.000Z' }, session)).body as { id: string };
    const secondTrade = (await json('/trades', 'POST', { ...baseTrade, symbol: 'NQ', opened_at: '2027-01-01T15:00:00.000Z' }, session)).body as { id: string };
    expect((await json(`/trades/${firstTrade.id}`, 'PUT', { ...baseTrade, symbol: 'ES', opened_at: '2026-12-31T15:00:00.000Z', notes: 'Updated and persisted' }, session)).body).toMatchObject({ notes: 'Updated and persisted' });
    expect((await request(`/trades/${firstTrade.id}`, {}, session)).body).toMatchObject({ trade: { notes: 'Updated and persisted' } });

    const accounts = (await request('/analytics/breakdown?by=account', {}, session)).body as { name: string }[];
    expect(accounts).toHaveLength(1);
    expect(accounts[0].name).toBe('Workflow Account Updated');
    const weeks = (await request('/analytics/breakdown?by=week', {}, session)).body as { name: string; total: number }[];
    expect(weeks).toEqual([{ name: '2026-W53', total: 2, wins: 2, losses: 0, breakeven: 0, winRate: '100.00', lossRate: '0.00', grossProfit: '18.00000000', grossLoss: '0.00000000', netPnl: '18.00000000', averageWin: '9.00000000', averageLoss: null, averageTrade: '9.00000000', payoffRatio: null, profitFactor: null, expectancy: '9.00000000', averageR: '2.25000000', bestTrade: '9.00000000', worstTrade: '9.00000000', largestWin: '9.00000000', largestLoss: null, consecutiveWins: 2, consecutiveLosses: 0, currentStreak: 2, maximumDrawdown: '0.00000000', currentDrawdown: '0.00000000', recoveryFactor: null, equity: expect.any(Array) }]);

    expect((await request(`/trades/${firstTrade.id}`, { method: 'DELETE' }, session)).response.status).toBe(200);
    expect((await request(`/trades/${secondTrade.id}`, { method: 'DELETE' }, session)).response.status).toBe(200);
    expect((await request(`/journal/${journal.id}`, { method: 'DELETE' }, session)).response.status).toBe(200);
    expect((await request(`/setups/${setup.id}`, { method: 'DELETE' }, session)).response.status).toBe(200);
    expect((await request(`/strategies/${strategy.id}`, { method: 'DELETE' }, session)).response.status).toBe(200);
    expect((await request(`/accounts/${account.id}`, { method: 'DELETE' }, session)).response.status).toBe(200);
    expect((await request(`/accounts/${account.id}`, {}, session)).response.status).toBe(404);
  }, 60000);
});
