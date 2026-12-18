import type {Account,Trade} from './types';
export function currencyOf(trade:Pick<Trade,'account_id'>,accounts:Account[],fallback='USD'){return accounts.find(a=>a.id===trade.account_id)?.currency??fallback;}
export function analysisScope(trades:Trade[],accounts:Account[],baseCurrency:string,accountId?:string){const currency=accountId?accounts.find(a=>a.id===accountId)?.currency??baseCurrency:baseCurrency;const scoped=trades.filter(t=>currencyOf(t,accounts,baseCurrency)===currency);return {trades:scoped,currency,excluded:trades.length-scoped.length};}
