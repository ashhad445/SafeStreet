import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, Max, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { AIService } from './ai.service';

// ── DTOs ───────────────────────────────────────────────────────────────────────

class ClassifyDto {
  @IsString() title: string;
  @IsString() description: string;
  @IsNumber() @Type(() => Number) latitude: number;
  @IsNumber() @Type(() => Number) longitude: number;
}

class NearbyIncidentDto {
  @IsString() id: string;
  @IsString() title: string;
  @IsString() description: string;
  @IsNumber() @Type(() => Number) latitude: number;
  @IsNumber() @Type(() => Number) longitude: number;
  @IsString() status: string;
}

class DuplicateCheckDto {
  @IsString() title: string;
  @IsString() description: string;
  @IsNumber() @Type(() => Number) latitude: number;
  @IsNumber() @Type(() => Number) longitude: number;
  @IsArray() nearby: NearbyIncidentDto[];
}

class DraftResponseDto {
  @IsString() incidentType: string;
  @IsString() resolutionNotes: string;
  @IsNumber() @Min(0) @Type(() => Number) daysOpen: number;
  @IsString() @IsOptional() citizenName?: string;
}

// ── Controller ─────────────────────────────────────────────────────────────────

@ApiTags('ai')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai')
export class AIController {
  constructor(private readonly ai: AIService) {}

  /** POST /ai/classify — classify an incident (called internally on submission) */
  @Post('classify')
  @Roles(Role.CITIZEN, Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Classify an incident via Gemini AI' })
  classify(@Body() dto: ClassifyDto) {
    return this.ai.classifyIncident(dto.title, dto.description, dto.latitude, dto.longitude);
  }

  /** POST /ai/duplicate-check — check if a new incident is a duplicate */
  @Post('duplicate-check')
  @Roles(Role.CITIZEN, Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Check for duplicate incidents using AI' })
  duplicateCheck(@Body() dto: DuplicateCheckDto) {
    return this.ai.detectDuplicate(dto.title, dto.description, dto.latitude, dto.longitude, dto.nearby);
  }

  /** POST /ai/draft-response — generate a citizen resolution message */
  @Post('draft-response')
  @Roles(Role.FIELD_WORKER, Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Draft a resolution message for the citizen' })
  draftResponse(@Body() dto: DraftResponseDto) {
    return this.ai.draftResolutionMessage(
      dto.incidentType,
      dto.resolutionNotes,
      dto.daysOpen,
      dto.citizenName,
    );
  }
}
