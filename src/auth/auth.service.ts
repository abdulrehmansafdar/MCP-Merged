import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { User } from '@prisma/client';
import { SignupDto } from './dtos/auth.dto.js';
import * as crypto from 'crypto';

type SanitizedUser = Omit<
  User,
  | 'password_hash'
  | 'createdAt'
  | 'updatedAt'
  | 'emailVerificationToken'
  | 'emailVerificationExpiry'
  | 'passwordResetToken'
  | 'passwordResetExpiry'
>;

export interface AuthResult {
  accessToken: string;
  user: SanitizedUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  private sanitizeUser(user: User): SanitizedUser {
    const {
      password_hash,
      createdAt,
      updatedAt,
      emailVerificationToken,
      emailVerificationExpiry,
      passwordResetToken,
      passwordResetExpiry,
      ...safe
    } = user;
    return safe;
  }

  private async signToken(user: User): Promise<string> {
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name ?? undefined,
    };
    return this.jwtService.signAsync(payload);
  }

  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  async signup(dto: SignupDto): Promise<{ message: string }> {
    const existing = await this.prisma.db.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const password_hash = await Bun.password.hash(dto.password);
    const emailVerificationToken = this.generateSecureToken();
    const expiryMinutes = parseInt(
      process.env.EMAIL_VERIFICATION_EMAIL_EXPIRY || '120',
    );
    const emailVerificationExpiry = new Date(
      Date.now() + expiryMinutes * 60 * 1000,
    );

    const user = await this.prisma.db.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        password_hash,
        emailVerificationToken,
        emailVerificationExpiry,
        isEmailVerified: false,
      },
    });

    // Send verification email
    try {
      await this.emailService.sendVerificationEmail(
        user,
        emailVerificationToken,
        expiryMinutes,
      );
    } catch (error) {
      // Log error but don't fail the signup process
      console.error('Failed to send verification email:', error);
    }

    return {
      message:
        'Check your email for verification instructions. The email is only valid for 24 hours.',
    };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = await this.prisma.db.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValid = await Bun.password.verify(password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isEmailVerified = user.isEmailVerified;
    if (!isEmailVerified) {
      throw new UnauthorizedException('Email is not verified');
    }

    const accessToken = await this.signToken(user);
    return { accessToken, user: this.sanitizeUser(user) };
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const user = await this.prisma.db.user.findFirst({
      where: {
        emailVerificationToken: token,
        emailVerificationExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    await this.prisma.db.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      },
    });

    return { message: 'Email verified successfully' };
  }

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const user = await this.prisma.db.user.findUnique({
      where: { email },
    });

    if (!user || user.isEmailVerified) {
      return {
        message:
          'If your email is registered and not verified, a verification email has been sent',
      };
    }

    const newToken = this.generateSecureToken();
    const expiryMinutes = parseInt(
      process.env.EMAIL_VERIFICATION_EXPIRY || '120',
    );
    const emailVerificationExpiry = new Date(
      Date.now() + expiryMinutes * 60 * 1000,
    );

    await this.prisma.db.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: newToken,
        emailVerificationExpiry,
      },
    });

    await this.emailService.sendVerificationEmail(
      user,
      newToken,
      expiryMinutes,
    );

    return { message: 'Verification email sent successfully' };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.prisma.db.user.findUnique({
      where: { email },
    });

    // Don't reveal whether user exists or not for security
    if (!user) {
      return {
        message:
          'If an account with that email exists, a password reset link has been sent',
      };
    }

    const passwordResetToken = this.generateSecureToken();
    const expiryMinutes = parseInt(
      process.env.PASSWORD_RESET_TOKEN_EXPIRY || '60',
    );
    const passwordResetExpiry = new Date(
      Date.now() + expiryMinutes * 60 * 1000,
    );

    await this.prisma.db.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken,
        passwordResetExpiry,
      },
    });

    try {
      await this.emailService.sendPasswordResetEmail(
        user,
        passwordResetToken,
        expiryMinutes,
      );
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw new BadRequestException('Failed to send password reset email');
    }

    return {
      message:
        'If an account with that email exists, a password reset link has been sent',
    };
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const user = await this.prisma.db.user.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const password_hash = await Bun.password.hash(newPassword);

    await this.prisma.db.user.update({
      where: { id: user.id },
      data: {
        password_hash,
        passwordResetToken: null,
        passwordResetExpiry: null,
      },
    });

    return { message: 'Password reset successfully' };
  }

  // Helper used by strategies/guards to fetch user profile by id if needed
  async validateUserById(userId: string): Promise<SanitizedUser | null> {
    const user = await this.prisma.db.user.findUnique({
      where: { id: userId },
    });
    return user ? this.sanitizeUser(user) : null;
  }
}
