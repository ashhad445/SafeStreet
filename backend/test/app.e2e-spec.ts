import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Role Protected Routes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let citizenToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = app.get<PrismaService>(PrismaService);
    await app.init();

    // Clean DB
    await prisma.incident.deleteMany();
    await prisma.user.deleteMany();

    // Seed Admin
    const adminRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'admin_e2e@test.com', password: 'password', name: 'Admin' });
    
    adminToken = adminRes.body.accessToken;

    // The registered user is CITIZEN by default. Let's make them ADMIN.
    const adminUser = await prisma.user.findUnique({ where: { email: 'admin_e2e@test.com' } });
    await prisma.user.update({ where: { id: adminUser.id }, data: { role: 'ADMIN' } });

    // Login to get the updated token with ADMIN role
    const adminLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin_e2e@test.com', password: 'password' });
    
    adminToken = adminLoginRes.body.accessToken;

    // Seed Citizen
    const citizenRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'citizen_e2e@test.com', password: 'password', name: 'Citizen' });
    
    citizenToken = citizenRes.body.accessToken;
  });

  afterAll(async () => {
    await prisma.incident.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  it('/analytics/sla (GET) - Citizen should be Forbidden', () => {
    return request(app.getHttpServer())
      .get('/analytics/sla')
      .set('Authorization', `Bearer ${citizenToken}`)
      .expect(403);
  });

  it('/analytics/sla (GET) - Admin should be OK', () => {
    return request(app.getHttpServer())
      .get('/analytics/sla')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('/incidents/heatmap (GET) - Citizen should be Forbidden', () => {
    return request(app.getHttpServer())
      .get('/incidents/heatmap')
      .set('Authorization', `Bearer ${citizenToken}`)
      .expect(403);
  });

  it('/incidents/heatmap (GET) - Admin should be OK', () => {
    return request(app.getHttpServer())
      .get('/incidents/heatmap')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
