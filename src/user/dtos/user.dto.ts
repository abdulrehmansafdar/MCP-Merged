import {
  IsEmail,
  IsString,
  IsOptional,
  IsBoolean,
  IsUrl,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @IsOptional()
  @IsBoolean()
  isAppAdmin?: boolean;
}

export class ChangePasswordDto {
  @IsString()
  oldPassword: string;

  @MinLength(8)
  newPassword: string;
}
