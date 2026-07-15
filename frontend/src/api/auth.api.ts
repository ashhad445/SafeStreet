import { api } from './axios';
import type { AuthResponse, LoginPayload, RegisterPayload } from '../types';

export const authApi = {
  register: (payload: RegisterPayload) =>
    api.post<AuthResponse>('/auth/register', payload).then((r) => r.data),

  login: (payload: LoginPayload) =>
    api.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  refresh: (refreshToken: string) =>
    api
      .post<AuthResponse>(
        '/auth/refresh',
        {},
        { headers: { Authorization: `Bearer ${refreshToken}` } },
      )
      .then((r) => r.data),

  logout: (refreshToken: string) =>
    api.post(
      '/auth/logout',
      {},
      { headers: { Authorization: `Bearer ${refreshToken}` } },
    ),

  getMe: () => api.get('/users/me').then((r) => r.data),
};
