import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*', // In production, restrict this
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(private config: ConfigService) {}

  async handleConnection(client: Socket) {
    // 1. Extract token from handshake auth or headers
    const authHeader = client.handshake.headers.authorization;
    const token = client.handshake.auth?.token || (authHeader ? authHeader.split(' ')[1] : null);

    if (!token) {
      this.logger.warn(`Client disconnected (no token): ${client.id}`);
      client.disconnect();
      return;
    }

    try {
      // 2. Verify JWT
      const secret = this.config.get<string>('JWT_SECRET');
      const payload = jwt.verify(token, secret!) as { sub: string; role: string };

      // 3. Attach user data to socket
      client.data.userId = payload.sub;
      client.data.role = payload.role;

      // 4. Join relevant rooms
      client.join(`user:${payload.sub}`);
      client.join(`role:${payload.role}`);

      this.logger.log(`Client connected: ${client.id} (User: ${payload.sub}, Role: ${payload.role})`);
    } catch (err) {
      this.logger.warn(`Client disconnected (invalid token): ${client.id}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // ── Broadcasters ─────────────────────────────────────────────────────────────

  /**
   * Broadcast an incident status change.
   * - To the specific citizen who reported it.
   * - To all supervisors.
   */
  broadcastStatusChange(incidentId: string, citizenId: string, status: string, message?: string) {
    const payload = { incidentId, status, message, timestamp: new Date().toISOString() };
    this.server.to(`user:${citizenId}`).emit('incident.status_changed', payload);
    this.server.to('role:SUPERVISOR').emit('incident.status_changed', payload);
    this.server.to('role:ADMIN').emit('incident.status_changed', payload);
  }

  /**
   * Broadcast an SLA warning/breach to all supervisors and admins.
   */
  broadcastSlaAlert(incidentId: string, referenceNumber: string, flag: 'AMBER' | 'RED') {
    const payload = { incidentId, referenceNumber, flag, timestamp: new Date().toISOString() };
    this.server.to('role:SUPERVISOR').emit('sla.alert', payload);
    this.server.to('role:ADMIN').emit('sla.alert', payload);
  }
}
