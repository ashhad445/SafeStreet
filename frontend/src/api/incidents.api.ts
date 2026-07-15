import { api } from './axios';

export type IncidentCategory =
  | 'POTHOLE' | 'DAMAGED_ROAD' | 'BROKEN_LIGHT'
  | 'ILLEGAL_DUMPING' | 'FLOODING' | 'PARK_DAMAGE' | 'OTHER';

export type IncidentStatus =
  | 'PENDING' | 'OPEN' | 'ASSIGNED' | 'EN_ROUTE'
  | 'ON_SITE' | 'RESOLVED' | 'CLOSED' | 'DUPLICATE';

export type Priority = 'CRITICAL' | 'HIGH' | 'STANDARD';

export interface IncidentPhoto { id: string; url: string; createdAt: string; }

export interface Incident {
  id: string;
  referenceNumber: string;
  title: string;
  description: string;
  category: IncidentCategory;
  department: string;
  priority: Priority;
  status: IncidentStatus;
  slaFlag: 'OK' | 'AMBER' | 'RED';
  latitude: number;
  longitude: number;
  addressText: string | null;
  slaDeadline: string | null;
  resolvedAt: string | null;
  aiOverridden: boolean;
  aiRationale?: string | null;
  aiConfidence?: number | null;
  citizenMessage?: string | null;
  createdAt: string;
  workerId?: string | null;
  citizenId?: string;
  photos: IncidentPhoto[];
  statusUpdates?: {
    id: string;
    status: IncidentStatus;
    notes?: string | null;
    createdAt: string;
  }[];
  worker?: { id: string; name: string; email: string } | null;
  citizen?: { id: string; name: string; email: string } | null;
}


export interface CreateIncidentPayload {
  title: string;
  description: string;
  category: IncidentCategory;
  latitude: number;
  longitude: number;
  addressText?: string;
}

export interface PaginatedIncidents {
  data: Incident[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface DuplicateWarning {
  __duplicate: boolean;
  score: number;
  matchedIncidentId: string | null;
  reasoning: string;
}

export const incidentsApi = {
  /** Citizen creates a new incident */
  create: (payload: CreateIncidentPayload) =>
    api.post<Incident | (Incident & DuplicateWarning)>('/incidents', payload).then((r) => r.data),

  /** Citizen: fetch own incidents */
  getMy: () =>
    api.get<Incident[]>('/incidents/my').then((r) => r.data),

  /** Field Worker: fetch only own assigned incidents */
  getAssigned: () =>
    api.get<Incident[]>('/incidents/assigned').then((r) => r.data),


  /** All roles: get incidents for map (lightweight) */
  getMap: (params?: Record<string, string>) =>
    api.get<Incident[]>('/incidents/map', { params }).then((r) => r.data),

  /** Supervisor/Admin: heatmap density grid */
  getHeatmap: () =>
    api
      .get<{ lat: number; lng: number; intensity: number }[]>('/incidents/heatmap')
      .then((r) => r.data),


  /** Find nearby incidents for duplicate detection */
  getNearby: (lat: number, lng: number, radius: number, category: IncidentCategory) =>
    api
      .get<Incident[]>('/incidents/nearby', {
        params: { lat, lng, radius, category },
      })
      .then((r) => r.data),

  /** Supervisor/Admin: paginated list */
  getAll: (params?: Record<string, any>) =>
    api.get<PaginatedIncidents>('/incidents', { params }).then((r) => r.data),

  /** Get single incident by ID */
  getOne: (id: string) =>
    api.get<Incident>(`/incidents/${id}`).then((r) => r.data),

  /** Upload photo for an incident */
  uploadPhoto: (incidentId: string, file: File) => {
    const form = new FormData();
    form.append('photo', file);
    return api
      .post(`/incidents/${incidentId}/photos`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  /** Ask AI to draft a response message */
  draftResponse: (payload: { incidentType: string; resolutionNotes: string; daysOpen: number; citizenName?: string }) =>
    api.post<{ message: string; tone: string }>('/ai/draft-response', payload).then((r) => r.data),

  /** Delete incident permanently (Admin only) */
  deleteIncident: (id: string) =>
    api.delete(`/incidents/${id}`).then((r) => r.data),
};
