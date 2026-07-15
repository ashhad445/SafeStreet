import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Department, Role } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(8) password: string;
  @ApiProperty({ enum: Role, required: false }) @IsEnum(Role) @IsOptional() role?: Role;
  @ApiProperty({ enum: Department, required: false }) @IsEnum(Department) @IsOptional() department?: Department;
}
