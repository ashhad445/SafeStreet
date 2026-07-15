import { ApiProperty } from '@nestjs/swagger';
import { Department, Role } from '@prisma/client';

export class UserProfileDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() email: string;
  @ApiProperty({ enum: Role }) role: Role;
  @ApiProperty({ enum: Department, nullable: true }) department: Department | null;
  @ApiProperty() createdAt: Date;
}

export class AuthResponseDto {
  @ApiProperty() accessToken: string;
  @ApiProperty() refreshToken: string;
  @ApiProperty({ type: UserProfileDto }) user: UserProfileDto;
}
