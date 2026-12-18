import { Transform } from 'class-transformer';
import { IsArray, IsDateString, IsEnum, IsInt, IsNumberString, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';
import { AttachmentType, Direction, ExecutionType, TradeOutcome, TradeStatus } from '../database/entities';
const NullEmpty=()=>Transform(({value})=>value===''?null:value);
export class TradeDto {
  @IsUUID() account_id:string; @IsString()@Length(1,40)symbol:string; @IsString()@Length(1,40)asset_class:string;
  @IsEnum(Direction)direction:Direction; @IsEnum(TradeStatus)status:TradeStatus; @IsDateString()opened_at:string; @IsOptional()@IsDateString()closed_at?:string|null;
  @IsOptional()@NullEmpty()@IsNumberString()entry_price?:string|null; @IsOptional()@NullEmpty()@IsNumberString()exit_price?:string|null;
  @IsOptional()@NullEmpty()@IsNumberString()stop_loss?:string|null; @IsOptional()@NullEmpty()@IsNumberString()take_profit?:string|null;
  @IsOptional()@NullEmpty()@IsNumberString()quantity?:string|null; @IsOptional()@NullEmpty()@IsNumberString()fees?:string;
  @IsOptional()@NullEmpty()@IsNumberString()risk_amount?:string|null; @IsOptional()@NullEmpty()@IsNumberString()risk_percent?:string|null;
  @IsNumberString()manual_net_pnl:string; @IsNumberString()manual_r_multiple:string; @IsEnum(TradeOutcome)outcome:TradeOutcome;
  @IsOptional()@NullEmpty()@IsUUID()strategy_id?:string|null; @IsOptional()@NullEmpty()@IsUUID()setup_id?:string|null;
  @IsOptional()@IsString()@MaxLength(80)session?:string|null;
  @IsOptional()@IsInt()@Min(1)@Max(5)confidence_score?:number|null; @IsOptional()@IsInt()@Min(1)@Max(5)execution_score?:number|null; @IsOptional()@IsInt()@Min(1)@Max(5)discipline_score?:number|null;
  @IsOptional()@IsString()@MaxLength(10000)entry_reason?:string|null; @IsOptional()@IsString()@MaxLength(10000)exit_reason?:string|null; @IsOptional()@IsString()@MaxLength(10000)trade_thesis?:string|null; @IsOptional()@IsString()@MaxLength(10000)notes?:string|null;
  @IsOptional()@IsArray()@IsUUID('4',{each:true})tag_ids?:string[];
}
export class ExecutionDto { @IsEnum(ExecutionType)type:ExecutionType;@IsNumberString()price:string;@IsNumberString()quantity:string;@IsNumberString()fee:string;@IsDateString()executed_at:string;@IsOptional()@IsString()@MaxLength(10000)notes?:string|null; }
export class ReviewDto { @IsOptional()@IsString()@MaxLength(10000)what_went_well?:string|null;@IsOptional()@IsString()@MaxLength(10000)what_went_wrong?:string|null;@IsOptional()@IsString()@MaxLength(10000)mistakes?:string|null;@IsOptional()@IsString()@MaxLength(10000)lessons?:string|null;@IsOptional()followed_plan?:boolean|null;@IsOptional()@IsInt()@Min(1)@Max(5)rating?:number|null; }
export class PsychologyDto { @IsOptional()@IsString()@MaxLength(100)emotion?:string|null;@IsOptional()@IsInt()@Min(1)@Max(5)confidence?:number|null;@IsOptional()@IsInt()@Min(1)@Max(5)discipline?:number|null;@IsOptional()@IsInt()@Min(1)@Max(5)stress?:number|null;@IsOptional()@IsInt()@Min(1)@Max(5)focus?:number|null;@IsOptional()@IsString()@MaxLength(10000)notes?:string|null; }
export class AttachmentDto { @IsEnum(AttachmentType)attachment_type:AttachmentType;@IsOptional()@IsString()@MaxLength(30)timeframe?:string;@IsOptional()@IsString()@MaxLength(1000)caption?:string; }
