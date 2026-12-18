import {describe,expect,it} from 'vitest';import Papa from 'papaparse';import {accountSchema,executionSchema,tradeSchema} from './validation';
const valid={account_id:'3b656d71-7d32-423e-95b6-9723d41ed50f',symbol:'nq',asset_class:'Futures',direction:'LONG',status:'CLOSED',opened_at:'2026-01-01T10:00:00Z',closed_at:'2026-01-01T11:00:00Z',entry_price:'20000',exit_price:'20050',quantity:'2',fees:'4',manual_net_pnl:'96',manual_r_multiple:'2',outcome:'WIN'};
describe('input validation',()=>{
 it('requires close data and normalizes symbols',()=>{expect(tradeSchema.parse(valid).symbol).toBe('NQ');expect(tradeSchema.safeParse({...valid,closed_at:null}).success).toBe(false);});
 it('accepts absent optional import fields',()=>{expect(tradeSchema.safeParse({...valid,stop_loss:null,take_profit:null,risk_amount:null,session:null}).success).toBe(true);});
 it('accepts a closed trade with only a manual result',()=>{const manual={...valid,entry_price:null,exit_price:null,quantity:null,manual_net_pnl:'42.5',manual_r_multiple:'1.75',outcome:'WIN'};expect(tradeSchema.parse(manual)).toMatchObject({manual_net_pnl:'42.5',manual_r_multiple:'1.75',outcome:'WIN'});});
 it('requires every manual result field',()=>{for(const field of ['manual_net_pnl','manual_r_multiple','outcome'] as const){expect(tradeSchema.safeParse({...valid,[field]:''}).success).toBe(false);}});
 it('rejects invalid execution types and prices',()=>{expect(executionSchema.safeParse({type:'FILL',price:'100',quantity:'1',executed_at:valid.opened_at}).success).toBe(false);expect(executionSchema.safeParse({type:'ENTRY',price:'NaN',quantity:'1',executed_at:valid.opened_at}).success).toBe(false);});
 it('rejects negative starting balance',()=>{expect(accountSchema.safeParse({name:'Test',account_type:'Demo',currency:'USD',starting_balance:-1}).success).toBe(false);});
 it('keeps precise account balances as decimal strings',()=>{const value='123456789012.12345678';expect(accountSchema.parse({name:'Test',account_type:'Demo',currency:'usd',starting_balance:value}).starting_balance).toBe(value);});
 it('parses quoted CSV fields safely for mapping',()=>{const parsed=Papa.parse<Record<string,string>>('symbol,entry_reason,quantity\nNQ,"Break, retest",2\n',{header:true,skipEmptyLines:true});expect(parsed.errors).toHaveLength(0);expect(parsed.data[0]).toEqual({symbol:'NQ',entry_reason:'Break, retest',quantity:'2'});});
});
