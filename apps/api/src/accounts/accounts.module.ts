import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsEnum, IsNumberString, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../common/auth';
import { AccountStatus, TradingAccount, Trade } from '../database/entities';

export class AccountDto {
  @IsString() @Length(1, 100) name: string;
  @IsOptional() @IsString() @MaxLength(100) broker?: string | null;
  @IsString() @Length(1, 50) account_type: string;
  @IsString() @Length(3, 3) currency: string;
  @IsNumberString() starting_balance: string;
  @IsOptional() @IsEnum(AccountStatus) status?: AccountStatus;
}

@Injectable()
export class AccountsService {
  constructor(@InjectRepository(TradingAccount) private repo: Repository<TradingAccount>, @InjectRepository(Trade) private trades: Repository<Trade>) {}
  list(userId: string) { return this.repo.find({ where: { user_id: userId }, order: { created_at: 'ASC' } }); }
  async get(userId: string, id: string) { const account = await this.repo.findOneBy({ id, user_id: userId }); if (!account) throw new NotFoundException('Account not found'); return account; }
  async create(userId: string, dto: AccountDto) { return this.repo.save(this.repo.create({ ...dto, currency: dto.currency.toUpperCase(), user_id: userId, status: dto.status ?? AccountStatus.ACTIVE })); }
  async update(userId: string, id: string, dto: AccountDto) { await this.get(userId, id); await this.repo.update({ id, user_id: userId }, { ...dto, currency: dto.currency.toUpperCase() }); return this.get(userId, id); }
  async archive(userId:string,id:string){const account=await this.get(userId,id);account.status=AccountStatus.ARCHIVED;return this.repo.save(account)}
  async remove(userId: string, id: string) { const account = await this.get(userId, id); if (await this.trades.existsBy({ account_id: id, user_id: userId })) { account.status = AccountStatus.ARCHIVED; return this.repo.save(account); } await this.repo.remove(account); return { deleted: true }; }
}

@ApiTags('Accounts') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('accounts')
export class AccountsController {
  constructor(private service: AccountsService) {}
  @Get() list(@CurrentUser() u: AuthUser) { return this.service.list(u.id); }
  @Get(':id') get(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.service.get(u.id, id); }
  @Post() create(@CurrentUser() u: AuthUser, @Body() dto: AccountDto) { return this.service.create(u.id, dto); }
  @Put(':id') update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: AccountDto) { return this.service.update(u.id, id, dto); }
  @Patch(':id/archive') archive(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.service.archive(u.id,id); }
  @Delete(':id') remove(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.service.remove(u.id, id); }
}
@Module({ imports: [TypeOrmModule.forFeature([TradingAccount, Trade])], providers: [AccountsService], controllers: [AccountsController], exports: [AccountsService] }) export class AccountsModule {}
