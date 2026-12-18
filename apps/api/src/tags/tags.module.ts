import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsHexColor, IsString, Length } from 'class-validator';
import { Repository } from 'typeorm';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../common/auth';
import { Tag } from '../database/entities';
class TagDto{@IsString()@Length(1,40)name:string;@IsHexColor()color:string}
@Injectable()export class TagsService{constructor(@InjectRepository(Tag)private repo:Repository<Tag>){}list(user_id:string){return this.repo.find({where:{user_id},order:{name:'ASC'}})}create(user_id:string,dto:TagDto){return this.repo.save(this.repo.create({...dto,user_id}))}async remove(user_id:string,id:string){const x=await this.repo.findOneBy({id,user_id});if(!x)throw new NotFoundException('Tag not found');await this.repo.remove(x);return{deleted:true}}}
@ApiTags('Tags')@ApiBearerAuth()@UseGuards(JwtAuthGuard)@Controller('tags')export class TagsController{constructor(private s:TagsService){}@Get()list(@CurrentUser()u:AuthUser){return this.s.list(u.id)}@Post()create(@CurrentUser()u:AuthUser,@Body()d:TagDto){return this.s.create(u.id,d)}@Delete(':id')remove(@CurrentUser()u:AuthUser,@Param('id')id:string){return this.s.remove(u.id,id)}}
@Module({imports:[TypeOrmModule.forFeature([Tag])],providers:[TagsService],controllers:[TagsController],exports:[TagsService]})export class TagsModule{}
