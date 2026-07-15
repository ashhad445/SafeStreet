import { Controller, Get, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('sla-compliance')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get SLA compliance rate per department (Admin only)' })
  getSlaCompliance() {
    return this.analyticsService.getSlaCompliance();
  }

  @Get('volume')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get incident volume over time (Admin only)' })
  getVolumeOverTime() {
    return this.analyticsService.getVolumeOverTime();
  }

  @Get('categories')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get incident category breakdown (Admin only)' })
  getCategoryBreakdown() {
    return this.analyticsService.getCategoryBreakdown();
  }
}
