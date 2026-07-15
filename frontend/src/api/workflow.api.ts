import { api } from './axios';

export type IncidentStatus =
  | 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'DUPLICATE';

export const workflowApi = {
  /** Assign incident to a field worker (Supervisor) */
  assign: (incidentId: string, workerId: string) =>
    api
      .patch(`/incidents/${incidentId}/assign`, { workerId })
      .then((r) => r.data),

  /** Any Role: Update incident status (with optional notes and citizen message) */
  updateStatus: (id: string, status: IncidentStatus, notes?: string, citizenMessage?: string) =>
    api.patch<Incident>(`/incidents/${id}/status`, { status, notes, citizenMessage }).then((r) => r.data),

  /** Override AI classification (Supervisor) */
  override: (
    incidentId: string,
    payload: { department?: string; priority?: string },
  ) =>
    api
      .patch(`/incidents/${incidentId}/override`, payload)
      .then((r) => r.data),
};
