import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getSlaCompliance() {
    // Group by department, count total incidents, and count incidents where slaFlag is RED
    const allIncidents = await this.prisma.incident.groupBy({
      by: ['department'],
      _count: { id: true },
    });

    const breachedIncidents = await this.prisma.incident.groupBy({
      by: ['department'],
      where: { slaFlag: 'RED' },
      _count: { id: true },
    });

    // Merge results
    return allIncidents.map((dept) => {
      const breached = breachedIncidents.find((b) => b.department === dept.department)?._count.id || 0;
      const total = dept._count.id;
      const complianceRate = total > 0 ? ((total - breached) / total) * 100 : 100;

      return {
        department: dept.department || 'UNASSIGNED',
        totalIncidents: total,
        breachedIncidents: breached,
        complianceRate: Math.round(complianceRate * 10) / 10,
      };
    });
  }

  async getVolumeOverTime() {
    // Fetch all incidents and group by date in memory (simpler than raw SQL for SQLite compatibility)
    const incidents = await this.prisma.incident.findMany({
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const timeline: Record<string, number> = {};
    incidents.forEach((inc) => {
      const date = new Date(inc.createdAt).toISOString().split('T')[0];
      timeline[date] = (timeline[date] || 0) + 1;
    });

    return Object.entries(timeline).map(([date, count]) => ({ date, count }));
  }

  async getCategoryBreakdown() {
    const categories = await this.prisma.incident.groupBy({
      by: ['category'],
      _count: { id: true },
    });

    return categories.map((c) => ({
      category: c.category,
      count: c._count.id,
    }));
  }
}
