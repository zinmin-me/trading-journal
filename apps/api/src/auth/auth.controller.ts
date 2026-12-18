import { Body, Controller, Get, HttpCode, Ip, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../common/auth';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './auth.dto';

@ApiTags('Authentication') @Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  private meta(req: Request, ip: string) { return { userAgent: req.get('user-agent'), ip }; }
  private cookie(res: Response, token: string) { res.cookie('tj_refresh', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false', sameSite: 'lax', path: '/api/auth', maxAge: this.auth.refreshTtlMs() }); }

  @Post('register') @Throttle({ default: { limit: 5, ttl: 60000 } }) @ApiOperation({ summary: 'Create a user and authenticated session' })
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Ip() ip: string, @Res({ passthrough: true }) res: Response) { const result = await this.auth.register(dto, this.meta(req, ip)); this.cookie(res, result.refreshToken); return { accessToken: result.accessToken, user: result.user }; }

  @Post('login') @HttpCode(200) @Throttle({ default: { limit: 8, ttl: 60000 } })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Ip() ip: string, @Res({ passthrough: true }) res: Response) { const result = await this.auth.login(dto, this.meta(req, ip)); this.cookie(res, result.refreshToken); return { accessToken: result.accessToken, user: result.user }; }

  @Post('refresh') @HttpCode(200) @Throttle({ default: { limit: 20, ttl: 60000 } })
  async refresh(@Req() req: Request, @Ip() ip: string, @Res({ passthrough: true }) res: Response) { const result = await this.auth.refresh(req.cookies?.tj_refresh as string | undefined, this.meta(req, ip)); this.cookie(res, result.refreshToken); return { accessToken: result.accessToken, user: result.user }; }

  @Post('logout') @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) { await this.auth.logout(req.cookies?.tj_refresh as string | undefined); res.clearCookie('tj_refresh', { path: '/api/auth' }); }

  @Get('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  me(@CurrentUser() user: AuthUser) { return this.auth.me(user.id); }
}
