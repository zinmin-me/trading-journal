import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Setup, Strategy, Tag, Trade, TradeAttachment, TradeExecution, TradeReview, TradeStatus, TradeTag, TradingAccount, PsychologyEntry } from '../database/entities';
import { StorageService } from '../storage/storage.service';
import { ExecutionDto, PsychologyDto, ReviewDto, TradeDto } from './trades.dto';
import { calculateTrade } from './trade-calculator';

@Injectable()
export class TradesService {
  constructor(
    @InjectRepository(Trade) private trades:Repository<Trade>, @InjectRepository(TradeExecution) private executions:Repository<TradeExecution>,
    @InjectRepository(TradeTag) private tradeTags:Repository<TradeTag>, @InjectRepository(Tag) private tags:Repository<Tag>,
    @InjectRepository(TradeReview) private reviews:Repository<TradeReview>, @InjectRepository(PsychologyEntry) private psychology:Repository<PsychologyEntry>,
    @InjectRepository(TradeAttachment) private attachments:Repository<TradeAttachment>, @InjectRepository(TradingAccount) private accounts:Repository<TradingAccount>,
    @InjectRepository(Strategy) private strategies:Repository<Strategy>, @InjectRepository(Setup) private setups:Repository<Setup>,
    private data:DataSource, private storage:StorageService,
  ){}
  list(user_id:string){return this.trades.find({where:{user_id},order:{opened_at:'DESC'}})}
  async owned(user_id:string,id:string){const trade=await this.trades.findOneBy({id,user_id});if(!trade)throw new NotFoundException('Trade not found');return trade}
  async detail(user_id:string,id:string){const trade=await this.owned(user_id,id);const [executions,attachments,review,psychology,tags]=await Promise.all([this.executions.find({where:{trade_id:id,user_id},order:{executed_at:'ASC'}}),this.attachments.find({where:{trade_id:id,user_id},order:{created_at:'ASC'}}),this.reviews.findOneBy({trade_id:id,user_id}),this.psychology.findOneBy({trade_id:id,user_id}),this.tradeTags.findBy({trade_id:id,user_id})]);const signed=await Promise.all(attachments.map(async a=>({...a,storage_path:a.object_key,url:await this.storage.signedReadUrl(a.object_key)})));return{trade,executions,attachments:signed,review,psychology,tagIds:tags.map(x=>x.tag_id)}}
  private async validateRefs(user_id:string,dto:TradeDto){if(!await this.accounts.existsBy({id:dto.account_id,user_id}))throw new BadRequestException('Account not found');if(dto.strategy_id&&!await this.strategies.existsBy({id:dto.strategy_id,user_id}))throw new BadRequestException('Strategy not found');if(dto.setup_id&&!await this.setups.existsBy({id:dto.setup_id,user_id}))throw new BadRequestException('Setup not found');if(dto.tag_ids?.length&&await this.tags.countBy({id:In(dto.tag_ids),user_id})!==new Set(dto.tag_ids).size)throw new BadRequestException('One or more tags were not found');if(dto.status===TradeStatus.CLOSED&&!dto.closed_at)throw new BadRequestException('Closed trades require a close date')}
  async saveTags(manager:ReturnType<DataSource['createEntityManager']>,user_id:string,trade_id:string,tagIds:string[]=[]){await manager.delete(TradeTag,{trade_id,user_id});if(tagIds.length)await manager.save(TradeTag,tagIds.map(tag_id=>manager.create(TradeTag,{trade_id,tag_id,user_id})))}
  async create(user_id:string,dto:TradeDto){await this.validateRefs(user_id,dto);return this.data.transaction(async m=>{const{tag_ids,...input}=dto;let trade=m.create(Trade,{...input,user_id,symbol:input.symbol.toUpperCase(),opened_at:new Date(input.opened_at),closed_at:input.closed_at?new Date(input.closed_at):null,manual_fees:input.fees??'0',fees:input.fees??'0'});Object.assign(trade,calculateTrade(trade));trade=await m.save(trade);await this.saveTags(m,user_id,trade.id,tag_ids);return trade})}
  async update(user_id:string,id:string,dto:TradeDto){await this.owned(user_id,id);await this.validateRefs(user_id,dto);return this.data.transaction(async m=>{const current=await m.findOneByOrFail(Trade,{id,user_id});const{tag_ids,...input}=dto;Object.assign(current,input,{symbol:input.symbol.toUpperCase(),opened_at:new Date(input.opened_at),closed_at:input.closed_at?new Date(input.closed_at):null,manual_fees:input.fees??'0'});const fills=await m.find(TradeExecution,{where:{trade_id:id,user_id}});Object.assign(current,calculateTrade(current,fills));const saved=await m.save(current);await this.saveTags(m,user_id,id,tag_ids);return saved})}
  async recalculate(user_id:string,id:string){const trade=await this.owned(user_id,id),fills=await this.executions.find({where:{trade_id:id,user_id}});Object.assign(trade,calculateTrade(trade,fills));return this.trades.save(trade)}
  async remove(user_id:string,id:string){const trade=await this.owned(user_id,id),files=await this.attachments.findBy({trade_id:id,user_id});for(const f of files)await this.storage.delete(f.object_key);await this.trades.remove(trade);return{deleted:true}}
  async addExecution(user_id:string,trade_id:string,dto:ExecutionDto){await this.owned(user_id,trade_id);const fill=await this.executions.save(this.executions.create({...dto,user_id,trade_id,executed_at:new Date(dto.executed_at)}));await this.recalculate(user_id,trade_id);return fill}
  async deleteExecution(user_id:string,trade_id:string,id:string){await this.owned(user_id,trade_id);const x=await this.executions.findOneBy({id,trade_id,user_id});if(!x)throw new NotFoundException('Execution not found');await this.executions.remove(x);await this.recalculate(user_id,trade_id);return{deleted:true}}
  async review(user_id:string,trade_id:string,dto:ReviewDto){await this.owned(user_id,trade_id);let x=await this.reviews.findOneBy({trade_id,user_id});if(x)Object.assign(x,dto);else x=this.reviews.create({...dto,trade_id,user_id});return this.reviews.save(x)}
  async savePsychology(user_id:string,trade_id:string,dto:PsychologyDto){await this.owned(user_id,trade_id);let x=await this.psychology.findOneBy({trade_id,user_id});if(x)Object.assign(x,dto);else x=this.psychology.create({...dto,trade_id,user_id,journal_entry_id:null});return this.psychology.save(x)}
}
