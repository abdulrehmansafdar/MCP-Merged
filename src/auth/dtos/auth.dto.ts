import { IsEmail, MinLength, IsString, IsNotEmpty } from 'class-validator';

/**
 * DTOs for authentication requests
 * Keep these free of decorators to avoid extra dependencies.
 */

export class LoginDto {
  @IsEmail()
  email: string;
  @MinLength(8)
  password: string;
}

export class SignupDto {
  @IsEmail()
  email: string;
  @MinLength(8)
  password: string;
  @IsString()
  @IsNotEmpty()
  name: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  email: string;
}
export class ResendVerificationDto {
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @MinLength(8)
  newPassword: string;
}

export class VerifyEmailDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}
