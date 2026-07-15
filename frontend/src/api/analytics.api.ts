import { api } from './axios';

export interface SlaCompliance {
  department: string;
  totalIncidents: number;
  breachedIncidents: number;
  complianceRate: number;
}

export interface VolumeData {
  date: string;
  count: number;
}

export interface CategoryData {
  category: string;
  count: number;
}

export const analyticsApi = {
  getSlaCompliance: () => api.get<SlaCompliance[]>('/analytics/sla-compliance').then((r) => r.data),
  getVolumeOverTime: () => api.get<VolumeData[]>('/analytics/volume').then((r) => r.data),
  getCategoryBreakdown: () => api.get<CategoryData[]>('/analytics/categories').then((r) => r.data),
};
