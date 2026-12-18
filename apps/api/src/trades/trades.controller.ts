import { BadRequestException, Body, Controller, Delete, Get, HttpCode, MaxFileSizeValidator, Module, Param, ParseFilePipe, Post, Put, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { Repository } from 'typeorm';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../common/auth';
import { PsychologyEntry, Setup, Strategy, Tag, Trade, TradeAttachment, TradeExecution, TradeReview, TradeTag, TradingAccount } from '../database/entities';
import { StorageService } from '../storage/storage.service';
import { AttachmentDto, ExecutionDto, PsychologyDto, ReviewDto, TradeDto } from './trades.dto';
import { TradesService } from './trades.service';

const mimeExt:Record<string,string>={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
function genuineImage(file:Express.Multer.File){const b=file.buffer;return file.mimetype==='image/png'&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||file.mimetype==='image/jpeg'&&b[0]===0xff&&b[1]===0xd8||file.mimetype==='image/webp'&&b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP'}

@ApiTags('Trades')@ApiBearerAuth()@UseGuards(JwtAuthGuard)@Controller('trades')
export class TradesController{
  constructor(private s:TradesService,@InjectRepository(TradeAttachment)private attachments:Repository<TradeAttachment>,private storage:StorageService){}
  @Get()list(@CurrentUser()u:AuthUser){return this.s.list(u.id)}
  @Get(':id')get(@CurrentUser()u:AuthUser,@Param('id')id:string){return this.s.detail(u.id,id)}
  @Post()create(@CurrentUser()u:AuthUser,@Body()d:TradeDto){return this.s.create(u.id,d)}
  @Put(':id')update(@CurrentUser()u:AuthUser,@Param('id')id:string,@Body()d:TradeDto){return this.s.update(u.id,id,d)}
  @Delete(':id')remove(@CurrentUser()u:AuthUser,@Param('id')id:string){return this.s.remove(u.id,id)}
  @Post(':id/executions')addExecution(@CurrentUser()u:AuthUser,@Param('id')id:string,@Body()d:ExecutionDto){return this.s.addExecution(u.id,id,d)}
  @Delete(':id/executions/:executionId')deleteExecution(@CurrentUser()u:AuthUser,@Param('id')id:string,@Param('executionId')executionId:string){return this.s.deleteExecution(u.id,id,executionId)}
  @Put(':id/review')review(@CurrentUser()u:AuthUser,@Param('id')id:string,@Body()d:ReviewDto){return this.s.review(u.id,id,d)}
  @Put(':id/psychology')psychology(@CurrentUser()u:AuthUser,@Param('id')id:string,@Body()d:PsychologyDto){return this.s.savePsychology(u.id,id,d)}

  @Post(':id/attachments')@ApiConsumes('multipart/form-data')@UseInterceptors(FileInterceptor('file',{limits:{fileSize:10*1024*1024,files:1}}))
  async upload(@CurrentUser()u:AuthUser,@Param('id')tradeId:string,@Body()dto:AttachmentDto,@UploadedFile(new ParseFilePipe({validators:[new MaxFileSizeValidator({maxSize:10*1024*1024})]}))file:Express.Multer.File){await this.s.owned(u.id,tradeId);if(!mimeExt[file.mimetype]||!genuineImage(file))throw new BadRequestException('Choose a genuine PNG, JPEG, or WebP image under 10 MB');const id=randomUUID(),safeBase=String(file.originalname||'chart').replace(extname(file.originalname),'').normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'chart',key=`users/${u.id}/trades/${tradeId}/attachments/${id}/${safeBase}-${randomUUID()}.${mimeExt[file.mimetype]}`;await this.storage.upload(key,file.buffer,file.mimetype,{userId:u.id,tradeId,attachmentId:id});try{return await this.attachments.save(this.attachments.create({id,user_id:u.id,trade_id:tradeId,object_key:key,original_filename:file.originalname.slice(0,255),mime_type:file.mimetype,file_size:file.size,attachment_type:dto.attachment_type,timeframe:dto.timeframe||null,caption:dto.caption||null}))}catch(error){await this.storage.delete(key);throw error}}
  @Get(':id/attachments/:attachmentId/url')async signed(@CurrentUser()u:AuthUser,@Param('id')tradeId:string,@Param('attachmentId')attachmentId:string){await this.s.owned(u.id,tradeId);const a=await this.attachments.findOneBy({id:attachmentId,trade_id:tradeId,user_id:u.id});if(!a)throw new BadRequestException('Attachment not found');return{url:await this.storage.signedReadUrl(a.object_key),expiresIn:900}}
  @Delete(':id/attachments/:attachmentId')@HttpCode(204)async deleteAttachment(@CurrentUser()u:AuthUser,@Param('id')tradeId:string,@Param('attachmentId')attachmentId:string){await this.s.owned(u.id,tradeId);const a=await this.attachments.findOneBy({id:attachmentId,trade_id:tradeId,user_id:u.id});if(!a)throw new BadRequestException('Attachment not found');await this.storage.delete(a.object_key);await this.attachments.remove(a)}
}
@Module({imports:[TypeOrmModule.forFeature([Trade,TradeExecution,TradeTag,Tag,TradeReview,PsychologyEntry,TradeAttachment,TradingAccount,Strategy,Setup])],providers:[TradesService],controllers:[TradesController],exports:[TradesService]})export class TradesModule{}
