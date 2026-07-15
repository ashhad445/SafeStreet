import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Delete,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IncidentsService } from './incidents.service';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { QueryIncidentsDto } from './dto/query-incidents.dto';
import {
  AssignIncidentDto,
  OverrideClassificationDto,
  UpdateIncidentStatusDto,
} from './dto/update-incident.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

// ── Multer storage config ─────────────────────────────────────────────────────
const photoStorage = diskStorage({
  destination: './uploads/incidents',
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});

@ApiTags('incidents')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly service: IncidentsService) {}

  /** POST /incidents — Citizen submits a new incident */
  @Post()
  @Roles(Role.CITIZEN)
  @ApiOperation({ summary: 'Submit a new incident (Citizen)' })
  create(@Body() dto: CreateIncidentDto, @CurrentUser() user: any) {
    return this.service.create(dto, user);
  }

  /** GET /incidents/assigned — Field Worker sees only their own assignments */
  @Get('assigned')
  @Roles(Role.FIELD_WORKER)
  @ApiOperation({ summary: 'Get incidents assigned to the current worker' })
  getAssigned(@CurrentUser('id') userId: string) {
    return this.service.findAssigned(userId);
  }

  /** GET /incidents/my — Citizen sees their own reports */

  @Get('my')
  @Roles(Role.CITIZEN)
  @ApiOperation({ summary: "Get citizen's own incidents" })
  getMy(@CurrentUser('id') userId: string) {
    return this.service.findMyCincidents(userId);
  }

  /** GET /incidents/map — lightweight pin data for map rendering */
  @Get('map')
  @Roles(Role.CITIZEN, Role.SUPERVISOR, Role.ADMIN, Role.FIELD_WORKER)
  @ApiOperation({ summary: 'Get all open incidents for map display' })
  getMap(@Query() query: QueryIncidentsDto) {
    return this.service.findForMap(query);
  }

  /** GET /incidents/heatmap — density grid for last 30 days */
  @Get('heatmap')
  @Roles(Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Get heatmap density data (last 30 days)' })
  getHeatmap() {
    return this.service.findHeatmap();
  }


  /** GET /incidents/nearby — proximity search for duplicate detection */
  @Get('nearby')
  @Roles(Role.CITIZEN, Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Find open incidents near a coordinate (duplicate check)' })
  getNearby(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('radius') radius: string,
    @Query('category') category: any,
  ) {
    return this.service.findNearby(
      parseFloat(lat),
      parseFloat(lng),
      parseFloat(radius) || 50,
      category,
    );
  }

  /** GET /incidents — all incidents with filters (Supervisor / Admin) */
  @Get()
  @Roles(Role.SUPERVISOR, Role.ADMIN, Role.FIELD_WORKER)
  @ApiOperation({ summary: 'List all incidents with filters (Supervisor / Admin)' })
  findAll(@Query() query: QueryIncidentsDto) {
    return this.service.findAll(query);
  }

  /** GET /incidents/:id — single incident detail */
  @Get(':id')
  @ApiOperation({ summary: 'Get incident by ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  /** PATCH /incidents/:id/status — Worker / Supervisor update status */
  @Patch(':id/status')
  @Roles(Role.FIELD_WORKER, Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Update incident status' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateIncidentStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.service.updateStatus(id, dto, user);
  }

  /** PATCH /incidents/:id/assign — Supervisor assigns worker */
  @Patch(':id/assign')
  @Roles(Role.SUPERVISOR)
  @ApiOperation({ summary: 'Assign incident to a field worker (Supervisor)' })
  assign(@Param('id') id: string, @Body() dto: AssignIncidentDto) {
    return this.service.assign(id, dto);
  }

  /** PATCH /incidents/:id/override — Supervisor overrides AI classification */
  @Patch(':id/override')
  @Roles(Role.SUPERVISOR, Role.ADMIN)
  @ApiOperation({ summary: 'Override AI classification (Supervisor)' })
  override(
    @Param('id') id: string,
    @Body() dto: OverrideClassificationDto,
    @CurrentUser() user: any,
  ) {
    return this.service.overrideClassification(id, dto, user);
  }

  /** POST /incidents/:id/photos — Upload a photo evidence */
  @Post(':id/photos')
  @Roles(Role.CITIZEN, Role.FIELD_WORKER)
  @UseInterceptors(FileInterceptor('photo', { storage: photoStorage }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a photo for an incident' })
  uploadPhoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    if (!file) throw new Error('No file uploaded');
    const url = `/uploads/incidents/${file.filename}`;
    return this.service.addPhoto(id, url, userId);
  }

  /** DELETE /incidents/:id — Delete an incident (Admin only) */
  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete an incident permanently (Admin)' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
