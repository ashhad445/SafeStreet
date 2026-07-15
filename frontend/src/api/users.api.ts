import { api } from './axios';

export interface Worker {
  id: string;
  name: string;
  email: string;
  department: string | null;
  role: string;
}

export const usersApi = {
  /** Supervisor/Admin: get all field workers (for assignment dropdown) */
  getWorkers: () =>
    api
      .get<Worker[]>('/users', { params: { role: 'FIELD_WORKER' } })
      .then((r) => (r.data as any[]).filter((u) => u.role === 'FIELD_WORKER')),
};
