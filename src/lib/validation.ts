import {z} from 'zod';
const optionalText=z.string().trim().max(10000).nullish().transform(v=>v||null);
const optionalNumber=z.union([z.string(),z.number()]).nullish().transform(v=>v===''||v==null?null:String(v)).pipe(z.string().regex(/^-?\d+(\.\d+)?$/).nullable());
const requiredNumber=z.union([z.string(),z.number()]).transform(String).pipe(z.string().regex(/^-?\d+(\.\d+)?$/));
const nonnegativeNumber=z.union([z.string(),z.number()]).transform(String).pipe(z.string().regex(/^\d+(\.\d+)?$/));
const optionalScore=z.coerce.number().int().min(1).max(5).optional().nullable();
export const accountSchema=z.object({name:z.string().trim().min(1).max(100),broker:optionalText,account_type:z.string().trim().min(1).max(50),currency:z.string().length(3).transform(v=>v.toUpperCase()),starting_balance:nonnegativeNumber,status:z.enum(['ACTIVE','ARCHIVED']).default('ACTIVE')});
export const strategySchema=z.object({name:z.string().trim().min(1).max(100),description:optionalText,rules:optionalText,active:z.boolean().default(true)});
export const setupSchema=z.object({name:z.string().trim().min(1).max(100),strategy_id:z.uuid().optional().nullable(),description:optionalText,entry_criteria:optionalText,invalidation_criteria:optionalText,management_rules:optionalText,active:z.boolean().default(true)});
export const tradeSchema=z.object({
 account_id:z.uuid(),symbol:z.string().trim().min(1).max(40).transform(v=>v.toUpperCase()),asset_class:z.string().trim().min(1).max(40),direction:z.enum(['LONG','SHORT']),status:z.enum(['OPEN','CLOSED','CANCELLED']),
 opened_at:z.iso.datetime({offset:true}),closed_at:z.iso.datetime({offset:true}).optional().nullable(),entry_price:optionalNumber,exit_price:optionalNumber,stop_loss:optionalNumber,take_profit:optionalNumber,quantity:optionalNumber,fees:optionalNumber,risk_amount:optionalNumber,risk_percent:optionalNumber,manual_net_pnl:requiredNumber,manual_r_multiple:requiredNumber,outcome:z.enum(['WIN','LOSS','BREAK_EVEN']),
 strategy_id:z.uuid().optional().nullable(),setup_id:z.uuid().optional().nullable(),session:optionalText,confidence_score:optionalScore,execution_score:optionalScore,discipline_score:optionalScore,
 entry_reason:optionalText,exit_reason:optionalText,trade_thesis:optionalText,notes:optionalText
}).refine(v=>v.status!=='CLOSED'||!!v.closed_at,{message:'Closed trades need a close date',path:['closed_at']});
export const executionSchema=z.object({type:z.enum(['ENTRY','EXIT','PARTIAL_EXIT','SCALE_IN']),price:z.string().regex(/^\d+(\.\d+)?$/),quantity:z.string().regex(/^\d+(\.\d+)?$/),fee:z.string().regex(/^\d+(\.\d+)?$/).default('0'),executed_at:z.iso.datetime({offset:true}),notes:optionalText});
export const journalSchema=z.object({date:z.iso.date(),title:z.string().trim().max(200).default(''),content:optionalText,market_context:optionalText,bias:optionalText,important_levels:optionalText,plan:optionalText,setups_to_watch:optionalText,risk_limits:optionalText,review:optionalText,what_went_well:optionalText,what_went_wrong:optionalText,mistakes:optionalText,lessons:optionalText,emotion:optionalText,discipline:optionalScore,focus:optionalScore,rating:optionalScore});
export const reviewSchema=z.object({what_went_well:optionalText,what_went_wrong:optionalText,mistakes:optionalText,lessons:optionalText,followed_plan:z.boolean().nullable(),rating:optionalScore});
export const psychologySchema=z.object({emotion:optionalText,confidence:optionalScore,discipline:optionalScore,stress:optionalScore,focus:optionalScore,notes:optionalText});
export const profileSchema=z.object({display_name:z.string().trim().max(100),timezone:z.string().min(1).max(100),default_currency:z.string().length(3).transform(v=>v.toUpperCase()),default_account_id:z.uuid().nullable(),default_risk_percent:optionalNumber,default_session:optionalText,appearance:z.enum(['dark','light','system'])});
export const tagSchema=z.object({name:z.string().trim().min(1).max(40),color:z.string().regex(/^#[0-9a-fA-F]{6}$/)});
export function formObject(form:FormData){return Object.fromEntries(form.entries());}
