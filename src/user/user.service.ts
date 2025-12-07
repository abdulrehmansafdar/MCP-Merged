import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { User } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateUserDto, ChangePasswordDto } from './dtos/user.dto';

type sanitizeUser = Omit<
  User,
  | 'password_hash'
  | 'emailVerificationToken'
  | 'emailVerificationExpiry'
  | 'passwordResetToken'
  | 'passwordResetExpiry'
>;
@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

  sanitizeUser(user: User): sanitizeUser {
    const {
      password_hash,
      emailVerificationToken,
      emailVerificationExpiry,
      passwordResetToken,
      passwordResetExpiry,
      ...rest
    } = user;
    return rest;
  }

  async getUserById(id: string) {
    const user = await this.prismaService.db.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.sanitizeUser(user);
  }

  async getUserByEmail(email: string) {
    const user = await this.prismaService.db.user.findUnique({
      where: { email },
    });
    if (!user) throw new NotFoundException('User not found');
    return this.sanitizeUser(user);
  }

  async getAllUsers(): Promise<sanitizeUser[]> {
    const users = await this.prismaService.db.user.findMany();
    return users.map((user) => this.sanitizeUser(user));
  }

  async updateUser(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.prismaService.db.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.prismaService.db.user.findUnique({
        where: { email: updateUserDto.email },
      });
      if (existingUser) {
        throw new ConflictException('Email already in use');
      }
    }

    const updatedUser = await this.prismaService.db.user.update({
      where: { id },
      data: updateUserDto,
    });

    return this.sanitizeUser(updatedUser);
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.prismaService.db.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('User not found');

    // Verify old password
    const isOldPasswordValid = await Bun.password.verify(
      changePasswordDto.oldPassword,
      user.password_hash,
    );
    if (!isOldPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash new password
    const newPasswordHash = await Bun.password.hash(
      changePasswordDto.newPassword,
    );

    // Update password
    await this.prismaService.db.user.update({
      where: { id: userId },
      data: { password_hash: newPasswordHash },
    });

    return { message: 'Password changed successfully' };
  }

  async deleteUserById(id: string) {
    const user = await this.prismaService.db.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    await this.prismaService.db.user.delete({ where: { id } });
    return { message: 'User deleted successfully' };
  }

  async deleteUserByEmail(email: string) {
    const user = await this.prismaService.db.user.findUnique({
      where: { email },
    });
    if (!user) throw new NotFoundException('User not found');
    await this.prismaService.db.user.delete({ where: { email } });
    return { message: 'User deleted successfully' };
  }
}
