import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { IsNull, Repository } from 'typeorm';
import { RefreshSession, User } from '../database/entities';
import { LoginDto, RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshSession) private readonly sessions: Repository<RefreshSession>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private publicUser(user: User) {
    return { id: user.id, email: user.email, display_name: user.display_name, timezone: user.timezone, default_currency: user.default_currency, default_account_id: user.default_account_id, default_risk_percent: user.default_risk_percent, default_session: user.default_session, appearance: user.appearance };
  }

  async register(dto: RegisterDto, meta: { userAgent?: string; ip?: string }) {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.exists({ where: { email } })) throw new ConflictException('An account with this email already exists');
    const user = this.users.create({ email, display_name: dto.displayName.trim(), passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }) });
    await this.users.save(user);
    return this.issue(user, meta);
  }

  async login(dto: LoginDto, meta: { userAgent?: string; ip?: string }) {
    const user = await this.users.createQueryBuilder('user').addSelect('user.passwordHash').where('user.email = :email', { email: dto.email.trim().toLowerCase() }).getOne();
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) throw new UnauthorizedException('Invalid email or password');
    return this.issue(user, meta);
  }

  private async issue(user: User, meta: { userAgent?: string; ip?: string }) {
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    const session = this.sessions.create({ user_id: user.id, tokenHash: '', expiresAt: new Date(Date.now() + this.refreshTtlMs()), revokedAt: null, replacedById: null, userAgent: meta.userAgent?.slice(0, 500) ?? null, ipAddress: meta.ip?.slice(0, 64) ?? null });
    await this.sessions.save(session);
    const raw = `${session.id}.${randomBytes(48).toString('base64url')}`;
    session.tokenHash = await argon2.hash(raw, { type: argon2.argon2id });
    await this.sessions.save(session);
    return { accessToken, refreshToken: raw, user: this.publicUser(user) };
  }

  async refresh(raw: string | undefined, meta: { userAgent?: string; ip?: string }) {
    if (!raw) throw new UnauthorizedException('Refresh token required');
    const [id] = raw.split('.', 1);
    const current = id ? await this.sessions.findOne({ where: { id, revokedAt: IsNull() } }) : null;
    if (!current || current.expiresAt <= new Date() || !(await argon2.verify(current.tokenHash, raw))) {
      if (current) await this.sessions.update({ id: current.id }, { revokedAt: new Date() });
      throw new UnauthorizedException('Refresh session is invalid or expired');
    }
    const user = await this.users.findOneByOrFail({ id: current.user_id });
    const next = await this.issue(user, meta);
    const nextId = next.refreshToken.split('.')[0];
    await this.sessions.update({ id: current.id, user_id: user.id }, { revokedAt: new Date(), replacedById: nextId });
    return next;
  }

  async logout(raw?: string) {
    const id = raw?.split('.')[0];
    if (id) await this.sessions.update({ id }, { revokedAt: new Date() });
  }

  async me(userId: string) { return this.publicUser(await this.users.findOneByOrFail({ id: userId })); }
  refreshTtlMs() { return Number(this.config.get('JWT_REFRESH_TTL_MS') ?? 30 * 24 * 60 * 60 * 1000); }
}
