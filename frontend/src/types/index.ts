export interface User {
  id: string;
  name: string;
  email: string;
  role: 'CITIZEN' | 'FIELD_WORKER' | 'SUPERVISOR' | 'ADMIN';
  department:
    | 'ROADS'
    | 'LIGHTING'
    | 'SANITATION'
    | 'PARKS'
    | 'DRAINAGE'
    | 'GENERAL'
    | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: User['role'];
  department?: User['department'];
}

export interface LoginPayload {
  email: string;
  password: string;
}
