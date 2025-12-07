import { Body, Controller, HttpCode, Post, Get, Query } from '@nestjs/common';
import { AuthService, AuthResult } from './auth.service.js';
import {
  LoginDto,
  SignupDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ResendVerificationDto,
} from './dtos/auth.dto.js';
import { ResponseService } from '../common/services/response.service.js';
import { ApiResponse } from '../common/interfaces/api-response.interface.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly responseService: ResponseService,
  ) {}

  @Post('signup')
  async signup(@Body() dto: SignupDto): Promise<ApiResponse<null>> {
    const result = await this.authService.signup(dto);
    return this.responseService.created(null, result.message);
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto): Promise<ApiResponse<AuthResult>> {
    const result = await this.authService.login(dto.email, dto.password);
    return this.responseService.success(result, 'Login successful');
  }

  @Get('verify-email')
  @HttpCode(200)
  async verifyEmail(@Query('token') token: string): Promise<ApiResponse<null>> {
    const result = await this.authService.verifyEmail(token);
    return this.responseService.success(null, result.message);
  }

  @Post('resend-verification')
  @HttpCode(200)
  async resendVerificationEmail(
    @Body() dto: ResendVerificationDto,
  ): Promise<ApiResponse<null>> {
    const result = await this.authService.resendVerificationEmail(dto.email);
    return this.responseService.success(null, result.message);
  }

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<ApiResponse<null>> {
    const result = await this.authService.forgotPassword(dto.email);
    return this.responseService.success(null, result.message);
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<ApiResponse<null>> {
    const result = await this.authService.resetPassword(
      dto.token,
      dto.newPassword,
    );
    return this.responseService.success(null, result.message);
  }
}
