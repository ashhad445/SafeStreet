import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { IncidentCategory } from '@prisma/client';

export class CreateIncidentDto {
  @ApiProperty({ example: 'Large pothole on King Street' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Deep pothole causing tyre damage near junction.' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: IncidentCategory })
  @IsEnum(IncidentCategory)
  category: IncidentCategory;

  @ApiProperty({ example: 24.7136 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  @Type(() => Number)
  latitude: number;

  @ApiProperty({ example: 46.6753 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  @Type(() => Number)
  longitude: number;

  @ApiPropertyOptional({ example: 'King Street, Al Rashid, Block 4' })
  @IsString()
  @IsOptional()
  addressText?: string;
}
