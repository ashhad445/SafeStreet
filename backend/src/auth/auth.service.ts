import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService, sanitizeUser } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private config: ConfigService,
    private prisma: PrismaService,
  ) {}

  // ── Register ─────────────────────────────────────────────────

  async register(dto: RegisterDto) {
    const user = await this.usersService.create(dto);
    return this.generateTokenPair(user);
  }

  // ── Login ────────────────────────────────────────────────────

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) throw new UnauthorizedException('Invalid credentials');

    return this.generateTokenPair(user);
  }

  // ── Refresh ───────────────────────────────────────────────────

  async refresh(userId: string, oldRefreshToken: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException();

    // Rotate: delete old token, issue new pair
    await this.prisma.refreshToken.deleteMany({
      where: { token: oldRefreshToken, userId },
    });

    return this.generateTokenPair(user);
  }

  // ── Logout ────────────────────────────────────────────────────

  async logout(userId: string, refreshToken: string) {
    await this.prisma.refreshToken.deleteMany({
      where: { token: refreshToken, userId },
    });
    return { message: 'Logged out successfully' };
  }

  // ── Validate refresh token (used by JwtRefreshStrategy) ───────

  async validateRefreshToken(userId: string, token: string) {
    const stored = await this.prisma.refreshToken.findFirst({
      where: { userId, token },
    });

    if (!stored || stored.expiresAt < new Date()) {
      if (stored) {
        await this.prisma.refreshToken.delete({ where: { id: stored.id } });
      }
      return null;
    }

    return this.usersService.findById(userId);
  }

  // ── Token generation ──────────────────────────────────────────

  private async generateTokenPair(user: any) {
    const payload = { sub: user.id, email: user.email, role: user.role };

    const accessToken = this.jwtService.sign(payload);

    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    const refreshExpiry = this.config.get<string>('JWT_REFRESH_EXPIRY', '7d');

    const refreshToken = this.jwtService.sign(
      { ...payload, jti: crypto.randomUUID() },
      { secret: refreshSecret, expiresIn: refreshExpiry as any },
    );

    // Persist refresh token (enables revocation)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: { token: refreshToken, userId: user.id, expiresAt },
    });

    return {
      accessToken,
      refreshToken,
      user: sanitizeUser(user),
    };
  }
}
