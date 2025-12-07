import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface JwtPayload {
  sub: string; // user id
  email: string;
  name?: string;
  iat?: number;
  exp?: number;
}

export type SafeUser = Omit<User, 'password_hash'>;

/**
 * JwtStrategy using passport-jwt and Nest's Passport integration.
 *
 * Usage:
 * - Provide this strategy in a module (e.g., AuthModule)
 * - Protect routes with `@UseGuards(AuthGuard('jwt'))`
 * - Ensure JWT_SECRET is set in environment variables
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // In production, ensure JWT_SECRET is set. This fallback is only for dev.
      secretOrKey: process.env.JWT_SECRET || 'CHANGE_ME_IN_PROD',
    });
  }

  /**
   * Called automatically by Passport once a token is verified.
   * Return value is assigned to `req.user`.
   */
  async validate(payload: JwtPayload): Promise<SafeUser> {
    if (!payload?.sub) {
      throw new UnauthorizedException('Token payload missing subject');
    }

    const user = await this.prisma.db.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    // Strip password hash before attaching to request
    const { password_hash, ...safe } = user;
    return safe;
  }
}
