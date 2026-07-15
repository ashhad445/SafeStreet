import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  Department,
  IncidentCategory,
  IncidentStatus,
  Priority,
} from '@prisma/client';

export class QueryIncidentsDto {
  @ApiPropertyOptional({ enum: Department })
  @IsEnum(Department)
  @IsOptional()
  department?: Department;

  @ApiPropertyOptional({ enum: IncidentStatus })
  @IsEnum(IncidentStatus)
  @IsOptional()
  status?: IncidentStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsEnum(Priority)
  @IsOptional()
  priority?: Priority;

  @ApiPropertyOptional({ enum: IncidentCategory })
  @IsEnum(IncidentCategory)
  @IsOptional()
  category?: IncidentCategory;

  @ApiPropertyOptional({ description: 'ISO date string start' })
  @IsString()
  @IsOptional()
  from?: string;

  @ApiPropertyOptional({ description: 'ISO date string end' })
  @IsString()
  @IsOptional()
  to?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  limit?: number = 20;
}
