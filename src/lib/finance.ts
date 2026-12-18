import Decimal from 'decimal.js';
import type { Execution,Trade } from './types';
Decimal.set({precision:32,rounding:Decimal.ROUND_HALF_UP});
const D=(v:Decimal.Value|null|undefined)=>new Decimal(v??0);
export type FinancialResult={entryPrice:string|null;exitPrice:string|null;quantity:string|null;grossPnl:string|null;fees:string;netPnl:string|null;riskAmount:string|null;rMultiple:string|null};
export function calculateTrade(input:{direction:'LONG'|'SHORT';entryPrice?:string|null;exitPrice?:string|null;quantity?:string|null;stopLoss?:string|null;fees?:string|null;riskAmount?:string|null;manualNetPnl?:string|null;manualRMultiple?:string|null;status:'OPEN'|'CLOSED'|'CANCELLED'},executions:Pick<Execution,'type'|'price'|'quantity'|'fee'>[]=[]):FinancialResult{
 const entries=executions.filter(e=>e.type==='ENTRY'||e.type==='SCALE_IN');
 const exits=executions.filter(e=>e.type==='EXIT'||e.type==='PARTIAL_EXIT');
 const weighted=(items:typeof entries)=>items.length?Decimal.sum(...items.map(e=>D(e.price).mul(e.quantity))).div(Decimal.sum(...items.map(e=>D(e.quantity)))):null;
 const entry=weighted(entries)??(input.entryPrice?D(input.entryPrice):null);
 const exit=weighted(exits)??(input.exitPrice?D(input.exitPrice):null);
 const qty=entries.length?Decimal.sum(...entries.map(e=>D(e.quantity))):(input.quantity?D(input.quantity):null);
 const closedQty=exits.length?Decimal.sum(...exits.map(e=>D(e.quantity))):qty;
 const fees=D(input.fees).plus(Decimal.sum(0,...executions.map(e=>D(e.fee))));
 const risk=input.riskAmount?D(input.riskAmount):(entry&&input.stopLoss&&qty?entry.minus(input.stopLoss).abs().mul(qty):null);
 const gross=input.status==='CLOSED'&&entry&&exit&&closedQty?exit.minus(entry).mul(closedQty).mul(input.direction==='LONG'?1:-1):null;
 const manualPnl=input.manualNetPnl!=null&&input.manualNetPnl!==''?D(input.manualNetPnl):null;
 const net=manualPnl?.minus(fees)??null;
 const r=input.manualRMultiple!=null&&input.manualRMultiple!==''?D(input.manualRMultiple):null;
 return {entryPrice:entry?.toFixed(8)??null,exitPrice:exit?.toFixed(8)??null,quantity:qty?.toFixed(8)??null,grossPnl:gross?.toFixed(8)??null,fees:fees.toFixed(8),netPnl:net?.toFixed(8)??null,riskAmount:risk?.toFixed(8)??null,rMultiple:r?.toFixed(8)??null};
}
export type Metrics={total:number;wins:number;losses:number;breakeven:number;winRate:string;lossRate:string;grossProfit:string;grossLoss:string;netPnl:string;averageWin:string|null;averageLoss:string|null;averageTrade:string|null;payoffRatio:string|null;profitFactor:string|null;expectancy:string|null;averageR:string|null;bestTrade:string|null;worstTrade:string|null;largestWin:string|null;largestLoss:string|null;consecutiveWins:number;consecutiveLosses:number;currentStreak:number;maximumDrawdown:string;currentDrawdown:string;recoveryFactor:string|null;equity:{date:string;pnl:number;equity:number;drawdown:number}[]};
export function metrics(trades:Pick<Trade,'status'|'net_pnl'|'r_multiple'|'closed_at'|'outcome'>[]):Metrics{
 const closed=trades.filter(t=>t.status==='CLOSED'&&t.outcome!=null).sort((a,b)=>(a.closed_at??'').localeCompare(b.closed_at??''));
 const outcomeOf=(trade:typeof closed[number])=>trade.outcome;
 const wins=closed.filter(t=>outcomeOf(t)==='WIN'),losses=closed.filter(t=>outcomeOf(t)==='LOSS');
 const total=closed.length, breakeven=closed.filter(t=>outcomeOf(t)==='BREAK_EVEN').length;
 const sum=(items:typeof closed)=>Decimal.sum(0,...items.map(t=>D(t.net_pnl)));
 const grossProfit=sum(wins),grossLoss=sum(losses),net=sum(closed);
 const averageWin=wins.length?grossProfit.div(wins.length):null,averageLoss=losses.length?grossLoss.div(losses.length):null;
 const rs=closed.filter(t=>t.r_multiple!=null);
 let equity=D(0),peak=D(0),maxDD=D(0),winRun=0,lossRun=0,maxWins=0,maxLosses=0;
 const curve=closed.map(t=>{
  const p=D(t.net_pnl);equity=equity.plus(p);peak=Decimal.max(peak,equity);const dd=peak.minus(equity);maxDD=Decimal.max(maxDD,dd);
  if(outcomeOf(t)==='WIN'){winRun++;lossRun=0;maxWins=Math.max(maxWins,winRun);}else if(outcomeOf(t)==='LOSS'){lossRun++;winRun=0;maxLosses=Math.max(maxLosses,lossRun);}else{winRun=0;lossRun=0;}
  return {date:t.closed_at??'',pnl:p.toNumber(),equity:equity.toNumber(),drawdown:dd.toNumber()};
 });
 const ordered=[...closed].sort((a,b)=>D(a.net_pnl).cmp(D(b.net_pnl)));
 const ratio=(a:Decimal,b:Decimal)=>b.isZero()?null:a.div(b).toFixed(4);
 return {total,wins:wins.length,losses:losses.length,breakeven,winRate:total?D(wins.length).div(total).mul(100).toFixed(2):'0',lossRate:total?D(losses.length).div(total).mul(100).toFixed(2):'0',grossProfit:grossProfit.toFixed(8),grossLoss:grossLoss.toFixed(8),netPnl:net.toFixed(8),averageWin:averageWin?.toFixed(8)??null,averageLoss:averageLoss?.toFixed(8)??null,averageTrade:total?net.div(total).toFixed(8):null,payoffRatio:averageWin&&averageLoss?ratio(averageWin,averageLoss.abs()):null,profitFactor:ratio(grossProfit,grossLoss.abs()),expectancy:total?net.div(total).toFixed(8):null,averageR:rs.length?Decimal.sum(...rs.map(t=>D(t.r_multiple))).div(rs.length).toFixed(4):null,bestTrade:ordered.at(-1)?.net_pnl??null,worstTrade:ordered[0]?.net_pnl??null,largestWin:wins.length?Decimal.max(...wins.map(t=>D(t.net_pnl))).toFixed(8):null,largestLoss:losses.length?Decimal.min(...losses.map(t=>D(t.net_pnl))).toFixed(8):null,consecutiveWins:maxWins,consecutiveLosses:maxLosses,currentStreak:winRun||(lossRun?-lossRun:0),maximumDrawdown:maxDD.toFixed(8),currentDrawdown:peak.minus(equity).toFixed(8),recoveryFactor:ratio(net,maxDD),equity:curve};
}
export function groupMetrics<T extends Trade>(trades:T[],key:(trade:T)=>string){const groups=new Map<string,T[]>();trades.forEach(t=>{const k=key(t)||'Unassigned';groups.set(k,[...(groups.get(k)??[]),t]);});return [...groups].map(([name,items])=>({name,...metrics(items)})).sort((a,b)=>D(b.netPnl).cmp(D(a.netPnl)));}
