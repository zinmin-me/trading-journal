import {describe,it,expect} from 'vitest';import {filtered,resolveRange} from './filters';import type {Trade} from '@/lib/types';
describe('timezone-aware filters',()=>{
 it('uses the configured trading date near UTC midnight',()=>{const trade={account_id:'a',symbol:'NQ',asset_class:'Futures',strategy_id:null,setup_id:null,session:'Asia',direction:'LONG',opened_at:'2026-01-01T23:30:00Z'} as Trade;expect(filtered([trade],{from:'2026-01-02',to:'2026-01-02'},'Asia/Bangkok')).toHaveLength(1);expect(filtered([trade],{from:'2026-01-02',to:'2026-01-02'},'UTC')).toHaveLength(0);});
 it('resolves a custom date range without changing it',()=>{expect(resolveRange({from:'2026-01-01',to:'2026-01-31'})).toEqual({from:'2026-01-01',to:'2026-01-31'});});
});
