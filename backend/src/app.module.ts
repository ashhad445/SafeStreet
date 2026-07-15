import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { IncidentsModule } from './incidents/incidents.module';
import { AIModule } from './ai/ai.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AnalyticsModule } from './analytics/analytics.module';

@Module({
  imports: [
    // ── Environment config (loads .env automatically) ─────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // ── Cron job scheduler (used for SLA tracker in Phase 7) ──
    ScheduleModule.forRoot(),

    // ── Database (Prisma — global) ────────────────────────────
    PrismaModule,

    // ── Static file serving (uploaded photos) ────────────────
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),

    // ── Phase 2: Auth & Users ─────────────────────────────────
    AuthModule,
    UsersModule,

    // ── Phase 3: Incidents ────────────────────────────────────
    IncidentsModule,

    // ── Phase 6: AI ───────────────────────────────────────────
    AIModule,

    // ── Phase 7: WebSockets ───────────────────────────────────
    NotificationsModule,

    // ── Phase 8: Analytics & Admin ────────────────────────────
    AnalyticsModule,

    // Phase 4+: DepartmentsModule etc.
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
