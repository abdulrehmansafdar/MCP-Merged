import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
  Patch,
  Delete,
  Body,
  ForbiddenException,
  HttpCode,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { AdminGuard } from 'src/auth/guards/admin.guard';
import { UserService } from './user.service';
import { ParseEmailPipe } from './email.pipe';
import { UpdateUserDto, ChangePasswordDto } from './dtos/user.dto';
import { ResponseService } from '../common/services/response.service.js';
import { ApiResponse } from '../common/interfaces/api-response.interface.js';

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly responseService: ResponseService,
  ) {}

  @Get('me')
  async get_current_user(@Req() req: any): Promise<ApiResponse<any>> {
    const user = this.userService.sanitizeUser(req.user);
    return this.responseService.success(
      user,
      'Current user retrieved successfully',
    );
  }

  @Get('all')
  @UseGuards(AdminGuard)
  async getAllUsers(): Promise<ApiResponse<any[]>> {
    const users = await this.userService.getAllUsers();
    return this.responseService.success(
      users,
      'All users retrieved successfully',
    );
  }
  @UseGuards(AdminGuard)
  @Get('email/:email')
  async getUserByEmail(
    @Param('email', ParseEmailPipe) email: string,
  ): Promise<ApiResponse<any>> {
    const user = await this.userService.getUserByEmail(email);
    return this.responseService.success(user, 'User retrieved successfully');
  }

  @Patch('change-password')
  @HttpCode(200)
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @Req() req: any,
  ): Promise<ApiResponse<null>> {
    const result = await this.userService.changePassword(
      req.user.id,
      changePasswordDto,
    );
    return this.responseService.success(null, result.message);
  }

  @UseGuards(AdminGuard)
  @Get(':id')
  async getUserById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<any>> {
    const user = await this.userService.getUserById(id);
    return this.responseService.success(user, 'User retrieved successfully');
  }

  @Patch(':id')
  async updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Req() req: any,
  ): Promise<ApiResponse<any>> {
    if (req.user.id !== id && !req.user.isAppAdmin) {
      throw new ForbiddenException('You can only update your own profile');
    }

    if (updateUserDto.isAppAdmin !== undefined && !req.user.isAppAdmin) {
      throw new ForbiddenException('Only admins can modify admin status');
    }

    const user = await this.userService.updateUser(id, updateUserDto);
    return this.responseService.success(user, 'User updated successfully');
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteUser(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<null>> {
    const result = await this.userService.deleteUserById(id);
    return this.responseService.success(null, result.message);
  }

  @Delete('email/:email')
  @UseGuards(AdminGuard)
  async deleteUserByEmail(
    @Param('email', ParseEmailPipe) email: string,
  ): Promise<ApiResponse<null>> {
    const result = await this.userService.deleteUserByEmail(email);
    return this.responseService.success(null, result.message);
  }
}
