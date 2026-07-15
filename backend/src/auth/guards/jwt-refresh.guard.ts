import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Protects the refresh-token endpoint.
 * Validates the long-lived refresh JWT (strategy: 'jwt-refresh').
 */
@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
