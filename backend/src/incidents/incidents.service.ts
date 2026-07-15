import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { QueryIncidentsDto } from './dto/query-incidents.dto';
import {
  AssignIncidentDto,
  OverrideClassificationDto,
  UpdateIncidentStatusDto,
} from './dto/update-incident.dto';
import {
  Department,
  IncidentCategory,
  IncidentStatus,
  Priority,
  Role,
} from '@prisma/client';
import { User } from '@prisma/client';
import { AIService } from '../ai/ai.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Haversine distance in kilometres */
function haversineKm(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** SLA deadline from priority */
function slaDeadline(priority: Priority): Date {
  const now = new Date();
  const hours = priority === 'CRITICAL' ? 24 : priority === 'HIGH' ? 72 : 168;
  return new Date(now.getTime() + hours * 3_600_000);
}

/** Zero-padded unique reference number: SS-2024-00001 */
async function generateRefNumber(prisma: PrismaService): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.incident.count();
  return `SS-${year}-${String(count + 1).padStart(5, '0')}`;
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class IncidentsService {
  private readonly logger = new Logger(IncidentsService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AIService,
    private notifications: NotificationsGateway,
  ) {}

  // ── Create ─────────────────────────────────────────────────────────────────

  async create(dto: CreateIncidentDto, citizen: User) {
    const referenceNumber = await generateRefNumber(this.prisma);

    // ── Step 1: Duplicate detection (≤50 m, same category) ──────────────────
    const nearby = await this.findNearby(dto.latitude, dto.longitude, 50, dto.category);
    let duplicateWarning: { isDuplicate: boolean; score: number; matchedIncidentId: string | null; reasoning: string } | null = null;

    if (nearby.length > 0) {
      const dupResult = await this.ai.detectDuplicate(
        dto.title, dto.description,
        dto.latitude, dto.longitude,
        nearby.map((n) => ({
          id: n.id, title: n.title, description: n.description,
          latitude: n.latitude, longitude: n.longitude, status: n.status,
        })),
      );

      if (dupResult.isDuplicate) {
        // Return the duplicate warning WITHOUT creating a new incident
        return {
          __duplicate: true,
          score: dupResult.score,
          matchedIncidentId: dupResult.matchedIncidentId,
          reasoning: dupResult.reasoning,
        };
      }
      duplicateWarning = dupResult; // score 0.4–0.74 — warn but proceed
    }

    // ── Step 2: AI Classification ────────────────────────────────────────
    const cls = await this.ai.classifyIncident(
      dto.title, dto.description, dto.latitude, dto.longitude,
    );

    this.logger.log(
      `AI classified "${dto.title}" as ${cls.category}/${cls.department}/${cls.priority} (confidence ${cls.confidence.toFixed(2)})`,
    );

    // ── Step 3: Persist incident with AI metadata ────────────────────────
    const incident = await this.prisma.incident.create({
      data: {
        referenceNumber,
        title:         dto.title,
        description:   dto.description,
        category:      cls.category,        // from AI
        department:    cls.department,      // from AI
        priority:      cls.priority,        // from AI
        status:        'OPEN',
        latitude:      dto.latitude,
        longitude:     dto.longitude,
        addressText:   dto.addressText,
        slaDeadline:   slaDeadline(cls.priority),
        citizenId:     citizen.id,
        aiRationale:   cls.rationale,
        aiConfidence:  cls.confidence,
      },
      include: { photos: true, statusUpdates: true },
    });

    return { ...incident, __duplicateWarning: duplicateWarning };
  }

  // ── Find all (with filters + pagination) ──────────────────────────────────

  async findAll(query: QueryIncidentsDto) {
    const { department, status, priority, category, from, to, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(department && { department }),
      ...(status     && { status }),
      ...(priority   && { priority }),
      ...(category   && { category }),
      ...(from || to
        ? {
            createdAt: {
              ...(from && { gte: new Date(from) }),
              ...(to   && { lte: new Date(to) }),
            },
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.incident.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { photos: true, citizen: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.incident.count({ where }),
    ]);

    return { data, total, page, limit, pages: Math.ceil(total / limit) };
  }

  // ── Find worker's assigned incidents ────────────────────────────────────

  async findAssigned(workerId: string) {
    return this.prisma.incident.findMany({
      where: { workerId },
      orderBy: [
        { status: 'asc' },
        { slaDeadline: 'asc' },
        { createdAt: 'desc' },
      ],
      include: {
        photos: true,
        statusUpdates: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
  }

  // ── Find citizen's own incidents ───────────────────────────────────────────

  async findMyCincidents(citizenId: string) {
    return this.prisma.incident.findMany({
      where: { citizenId },
      orderBy: { createdAt: 'desc' },
      include: { photos: true, statusUpdates: { orderBy: { createdAt: 'desc' }, take: 5 } },
    });
  }

  // ── Find single incident ───────────────────────────────────────────────────

  async findOne(id: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
      include: {
        photos: true,
        statusUpdates: { orderBy: { createdAt: 'desc' } },
        citizen: { select: { id: true, name: true, email: true } },
        worker:  { select: { id: true, name: true, email: true } },
      },
    });
    if (!incident) throw new NotFoundException(`Incident ${id} not found`);
    return incident;
  }

  // ── Map data (lat/lng + lightweight metadata) ──────────────────────────────

  async findForMap(query: QueryIncidentsDto) {
    const where: any = {
      status: { notIn: ['CLOSED', 'DUPLICATE'] as IncidentStatus[] },
      ...(query.department && { department: query.department }),
      ...(query.category   && { category: query.category }),
      ...(query.priority   && { priority: query.priority }),
    };

    return this.prisma.incident.findMany({
      where,
      select: {
        id: true, referenceNumber: true,
        title: true, category: true, department: true,
        priority: true, status: true, slaFlag: true,
        latitude: true, longitude: true,
      },
    });
  }

  // ── Heatmap density (last 30 days, grouped by geo-grid) ───────────────────

  async findHeatmap() {
    const since = new Date(Date.now() - 30 * 24 * 3_600_000);
    const points = await this.prisma.incident.findMany({
      where: { createdAt: { gte: since } },
      select: { latitude: true, longitude: true, priority: true },
    });

    // Each point: [lat, lng, intensity] where intensity 0-1
    const intensityMap: Record<string, { lat: number; lng: number; count: number }> = {};
    for (const p of points) {
      // Bucket to 3 decimal places (~100m grid)
      const key = `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`;
      const w = p.priority === 'CRITICAL' ? 3 : p.priority === 'HIGH' ? 2 : 1;
      if (!intensityMap[key]) intensityMap[key] = { lat: p.latitude, lng: p.longitude, count: 0 };
      intensityMap[key].count += w;
    }

    const values = Object.values(intensityMap);
    const maxCount = Math.max(...values.map((v) => v.count), 1);

    return values.map((v) => ({
      lat: v.lat,
      lng: v.lng,
      intensity: Math.min(v.count / maxCount, 1),
    }));
  }

  // ── Proximity query (for duplicate detection) ──────────────────────────────

  async findNearby(lat: number, lng: number, radiusMetres: number, category: IncidentCategory) {
    const radiusKm = radiusMetres / 1000;
    // bounding box pre-filter (~1° lat ≈ 111 km)
    const deltaLat = radiusKm / 111;
    const deltaLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));

    const candidates = await this.prisma.incident.findMany({
      where: {
        category,
        status: { notIn: ['CLOSED', 'DUPLICATE'] as IncidentStatus[] },
        latitude:  { gte: lat - deltaLat, lte: lat + deltaLat },
        longitude: { gte: lng - deltaLng, lte: lng + deltaLng },
      },
      select: { id: true, referenceNumber: true, title: true, description: true, latitude: true, longitude: true, status: true },
    });

    // Exact Haversine filter
    return candidates.filter(
      (c) => haversineKm(lat, lng, c.latitude, c.longitude) * 1000 <= radiusMetres,
    );
  }

  // ── Status update (worker / supervisor) ───────────────────────────────────

  async updateStatus(id: string, dto: UpdateIncidentStatusDto, updatedBy: User) {
    const incident = await this.findOne(id);

    // Workers can only update their assigned incidents
    if (
      updatedBy.role === 'FIELD_WORKER' &&
      incident.workerId !== updatedBy.id
    ) {
      throw new ForbiddenException('You can only update your own assigned incidents');
    }

    const resolvedAt =
      dto.status === 'RESOLVED' || dto.status === 'CLOSED'
        ? new Date()
        : undefined;

    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        status: dto.status,
        ...(resolvedAt && { resolvedAt, resolutionNotes: dto.notes, citizenMessage: dto.citizenMessage }),
        statusUpdates: {
          create: {
            status:    dto.status,
            notes:     dto.notes,
            updatedById: updatedBy.id,
          },
        },
      },
      include: { statusUpdates: { orderBy: { createdAt: 'desc' } } },
    });

    // Broadcast status change
    this.notifications.broadcastStatusChange(
      updated.id,
      updated.citizenId,
      updated.status,
      dto.citizenMessage || dto.notes || undefined
    );

    return updated;
  }

  // ── Assign worker (supervisor) ─────────────────────────────────────────────

  async assign(id: string, dto: AssignIncidentDto) {
    await this.findOne(id);
    return this.prisma.incident.update({
      where: { id },
      data: { workerId: dto.workerId, status: 'ASSIGNED' },
    });
  }

  // ── Override AI classification (supervisor) ────────────────────────────────

  async overrideClassification(id: string, dto: OverrideClassificationDto, user: User) {
    if (user.role !== 'SUPERVISOR' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Only supervisors and admins can override classification');
    }

    return this.prisma.incident.update({
      where: { id },
      data: {
        ...(dto.department && { department: dto.department }),
        ...(dto.priority && { 
          priority: dto.priority,
          slaDeadline: slaDeadline(dto.priority),
        }),
        aiOverridden: true,
      },
    });
  }

  // ── Phase 7: SLA Cron Job ──────────────────────────────────────────────────

  @Cron(CronExpression.EVERY_HOUR)
  async checkSLAs() {
    this.logger.log('Running SLA check cron job...');
    const now = new Date().getTime();

    // Find all active incidents
    const activeIncidents = await this.prisma.incident.findMany({
      where: {
        status: { in: ['OPEN', 'ASSIGNED', 'EN_ROUTE', 'ON_SITE'] },
        slaFlag: { not: 'RED' }, // No need to re-check already breached
      },
    });

    let amberCount = 0;
    let redCount = 0;

    for (const incident of activeIncidents) {
      const deadline = new Date(incident.slaDeadline).getTime();
      const created = new Date(incident.createdAt).getTime();
      
      const totalDuration = deadline - created;
      const remaining = deadline - now;
      const isBreached = remaining <= 0;
      const isAmber = remaining > 0 && remaining <= totalDuration * 0.2; // Within 20% of deadline

      let newFlag = incident.slaFlag;
      if (isBreached) newFlag = 'RED';
      else if (isAmber) newFlag = 'AMBER';

      if (newFlag !== incident.slaFlag) {
        await this.prisma.incident.update({
          where: { id: incident.id },
          data: { slaFlag: newFlag },
        });

        this.logger.warn(`Incident ${incident.referenceNumber} SLA escalated to ${newFlag}`);
        
        // Notify Supervisors
        this.notifications.broadcastSlaAlert(incident.id, incident.referenceNumber, newFlag as 'AMBER' | 'RED');

        if (newFlag === 'AMBER') amberCount++;
        if (newFlag === 'RED') redCount++;
      }
    }

    if (amberCount > 0 || redCount > 0) {
      this.logger.log(`SLA checks complete. ${amberCount} escalated to AMBER, ${redCount} breached (RED).`);
    } else {
      this.logger.log('SLA checks complete. No escalations.');
    }
  }

  // ── Attach photo to incident ───────────────────────────────────────────────

  async addPhoto(incidentId: string, url: string, userId: string) {
    const incident = await this.findOne(incidentId);

    if (
      incident.citizenId !== userId &&
      incident.workerId !== userId
    ) {
      throw new ForbiddenException('Only the reporter or assigned worker can add photos');
    }

    return this.prisma.incidentPhoto.create({
      data: { incidentId, url },
    });
  }
  // ── Delete Incident (Admin Only) ───────────────────────────────────────────

  async remove(id: string) {
    const incident = await this.findOne(id);
    if (!incident) throw new NotFoundException(`Incident ${id} not found`);

    // Cascade delete is usually handled by Prisma, but let's delete the incident directly.
    return this.prisma.incident.delete({
      where: { id },
    });
  }
}
