import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Department, Role } from '@prisma/client';

export class UpdateUserDto {
  @ApiProperty({ required: false }) @IsString() @IsOptional() name?: string;
  @ApiProperty({ enum: Role, required: false }) @IsEnum(Role) @IsOptional() role?: Role;
  @ApiProperty({ enum: Department, required: false }) @IsEnum(Department) @IsOptional() department?: Department;
}
