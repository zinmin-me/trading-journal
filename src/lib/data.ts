import { requireUser } from '@/lib/auth';
import { apiFetch } from './api';
import type { Account,Attachment,Execution,Journal,Profile,Psychology,Review,Setup,Strategy,Tag,Trade } from './types';

export async function getContext(){
 const {user}=await requireUser();
 const [accounts,strategies,setups,tags]=await Promise.all([apiFetch<Account[]>('/accounts'),apiFetch<Strategy[]>('/strategies'),apiFetch<Setup[]>('/setups'),apiFetch<Tag[]>('/tags')]);
 const profile:Profile={id:user.id,display_name:user.display_name,avatar_url:null,timezone:user.timezone,default_currency:user.default_currency,default_account_id:user.default_account_id,default_risk_percent:user.default_risk_percent,default_session:user.default_session,appearance:user.appearance};
 return {user,accounts,strategies,setups,profile,tags};
}
export async function getTrades(){await requireUser();return apiFetch<Trade[]>('/trades')}
export async function getTrade(id:string){await requireUser();return apiFetch<{trade:Trade;executions:Execution[];attachments:(Attachment&{url:string})[];review:Review|null;psychology:Psychology|null;tagIds:string[]}>(`/trades/${id}`)}
export async function getJournals(){await requireUser();return apiFetch<Journal[]>('/journal')}
export async function getPsychologyEntries(){await requireUser();return apiFetch<Psychology[]>('/psychology')}
