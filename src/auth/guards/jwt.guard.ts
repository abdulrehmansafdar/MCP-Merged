import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JwtAuthGuard
 * - Uses Passport's JWT strategy
 * - Protect routes with: @UseGuards(JwtAuthGuard)
 * - Ensures req.user is populated with the value returned by JwtStrategy.validate
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
