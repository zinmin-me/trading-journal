export type Trade = {
 id:string; user_id:string; account_id:string; symbol:string; asset_class:string; direction:'LONG'|'SHORT'; status:'OPEN'|'CLOSED'|'CANCELLED'; opened_at:string; closed_at:string|null;
 entry_price:string|null; exit_price:string|null; stop_loss:string|null; take_profit:string|null; quantity:string|null;
 gross_pnl:string|null; manual_fees:string; fees:string; net_pnl:string|null; manual_net_pnl:string|null; risk_amount:string|null; risk_percent:string|null; r_multiple:string|null; manual_r_multiple:string|null; outcome:'WIN'|'LOSS'|'BREAK_EVEN'|null;
 strategy_id:string|null; setup_id:string|null; session:string|null; confidence_score:number|null; execution_score:number|null; discipline_score:number|null;
 entry_reason:string|null; exit_reason:string|null; trade_thesis:string|null; notes:string|null; created_at:string; updated_at:string;
};
export type Account = {id:string;user_id:string;name:string;broker:string|null;account_type:string;currency:string;starting_balance:string;status:'ACTIVE'|'ARCHIVED';created_at:string;updated_at:string};
export type Strategy = {id:string;user_id:string;name:string;description:string|null;rules:string|null;active:boolean;created_at:string;updated_at:string};
export type Setup = {id:string;user_id:string;strategy_id:string|null;name:string;description:string|null;entry_criteria:string|null;invalidation_criteria:string|null;management_rules:string|null;active:boolean;created_at:string;updated_at:string};
export type Journal = {id:string;user_id:string;date:string;title:string;content:string|null;market_context:string|null;bias:string|null;important_levels:string|null;plan:string|null;setups_to_watch:string|null;risk_limits:string|null;review:string|null;what_went_well:string|null;what_went_wrong:string|null;mistakes:string|null;lessons:string|null;emotion:string|null;discipline:number|null;focus:number|null;rating:number|null};
export type Profile = {id:string;display_name:string;avatar_url:string|null;timezone:string;default_currency:string;default_account_id:string|null;default_risk_percent:string|null;default_session:string|null;appearance:'dark'|'light'|'system'};
export type Execution = {id:string;trade_id:string;user_id:string;type:'ENTRY'|'EXIT'|'PARTIAL_EXIT'|'SCALE_IN';price:string;quantity:string;fee:string;executed_at:string;notes:string|null};
export type Attachment = {id:string;trade_id:string;storage_path:string;attachment_type:string;caption:string|null;timeframe:string|null;created_at:string};
export type Review = {id:string;trade_id:string;what_went_well:string|null;what_went_wrong:string|null;mistakes:string|null;lessons:string|null;followed_plan:boolean|null;rating:number|null};
export type Psychology = {id:string;trade_id:string|null;journal_entry_id:string|null;emotion:string|null;confidence:number|null;discipline:number|null;stress:number|null;focus:number|null;notes:string|null};
export type Tag = {id:string;name:string;color:string};
