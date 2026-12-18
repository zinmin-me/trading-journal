import { Body, Controller, Get, Module, Put, UnauthorizedException, UseGuards } from '@nestjs/common';
import * as argon2 from 'argon2';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../common/auth';
import { TradingAccount, User } from '../database/entities';
import { ChangePasswordDto,UpdateProfileDto } from './users.dto';

@ApiTags('Users') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('users')
export class UsersController {
  constructor(@InjectRepository(User) private users: Repository<User>, @InjectRepository(TradingAccount) private accounts: Repository<TradingAccount>) {}
  @Get('me') async me(@CurrentUser() auth: AuthUser) { const u = await this.users.findOneByOrFail({ id: auth.id }); return { id: u.id, email: u.email, display_name: u.display_name, timezone: u.timezone, default_currency: u.default_currency, default_account_id: u.default_account_id, default_risk_percent: u.default_risk_percent, default_session: u.default_session, appearance: u.appearance }; }
  @Put('me') async update(@CurrentUser() auth: AuthUser, @Body() dto: UpdateProfileDto) { if (dto.default_account_id && !(await this.accounts.existsBy({ id: dto.default_account_id, user_id: auth.id }))) dto.default_account_id = null; await this.users.update({ id: auth.id }, { ...dto, default_currency: dto.default_currency.toUpperCase() }); return this.me(auth); }
  @Put('me/password') async password(@CurrentUser()auth:AuthUser,@Body()dto:ChangePasswordDto){const user=await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.id=:id',{id:auth.id}).getOneOrFail();if(!await argon2.verify(user.passwordHash,dto.currentPassword))throw new UnauthorizedException('Current password is incorrect');user.passwordHash=await argon2.hash(dto.newPassword,{type:argon2.argon2id});await this.users.save(user);return{updated:true}}
}
@Module({ imports: [TypeOrmModule.forFeature([User, TradingAccount])], controllers: [UsersController], exports: [TypeOrmModule] })
export class UsersModule {}
