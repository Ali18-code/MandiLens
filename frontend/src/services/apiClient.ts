export type UserRole = 'farmer' | 'buyer' | 'reporter' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type PreferredLanguage = 'en' | 'ur';
export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  database: {
    status: 'connected' | 'disconnected';
    engine: string;
    version: string | null;
  };
  timestamp: string;
}

export interface FarmerProfile {
  id: number;
  userId: number;
  farmName: string | null;
  district: string | null;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  showPhonePublicly: boolean;
}

export interface BuyerProfile {
  id: number;
  userId: number;
  businessName: string | null;
  businessType: string | null;
  district: string | null;
  verificationStatus: VerificationStatus;
  showPhonePublicly: boolean;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  preferredLanguage: PreferredLanguage;
  verificationStatus: VerificationStatus;
  farmerProfile?: FarmerProfile | null;
  buyerProfile?: BuyerProfile | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export interface RegisterPayload {
  name: string;
  email?: string;
  phone?: string;
  password: string;
  role: 'farmer' | 'buyer';
  preferredLanguage?: PreferredLanguage;
  district?: string;
  farmName?: string;
  businessName?: string;
  businessType?: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  preferredLanguage?: PreferredLanguage;
  farmerProfile?: {
    farmName?: string;
    district?: string;
    address?: string;
    showPhonePublicly?: boolean;
  };
  buyerProfile?: {
    businessName?: string;
    businessType?: string;
    district?: string;
    showPhonePublicly?: boolean;
  };
}

export interface AdminUpdateUserPayload {
  status?: UserStatus;
  verificationStatus?: VerificationStatus;
  role?: UserRole;
}

export interface CropUnit {
  id: number;
  cropId: number;
  unitCode: string;
  unitLabel: string;
  baseUnitFactor: string;
}

export interface Crop {
  id: number;
  nameEn: string;
  nameUr: string | null;
  category: string;
  active: boolean;
  units: CropUnit[];
}

export interface Mandi {
  id: number;
  name: string;
  city: string;
  district: string;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  active: boolean;
}

export interface CreateCropPayload {
  nameEn: string;
  nameUr?: string;
  category: string;
  active?: boolean;
}

export interface UpdateCropPayload {
  nameEn?: string;
  nameUr?: string;
  category?: string;
  active?: boolean;
}

export interface CreateCropUnitPayload {
  unitCode: string;
  unitLabel: string;
  baseUnitFactor: number;
}

export interface CreateMandiPayload {
  name: string;
  city: string;
  district: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  active?: boolean;
}

export interface UpdateMandiPayload {
  name?: string;
  city?: string;
  district?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  active?: boolean;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '/api/v1';

const ACCESS_TOKEN_KEY = 'mandilens_access_token';
const REFRESH_TOKEN_KEY = 'mandilens_refresh_token';

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        tokenStorage.clear();
        return null;
      }

      const data = (await response.json()) as AuthResponse;
      tokenStorage.setTokens(data.accessToken, data.refreshToken);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request<T>(
  path: string,
  init?: RequestInit & { auth?: boolean; retry?: boolean },
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (init?.auth) {
    const token = tokenStorage.getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (response.status === 401 && init?.auth && init.retry !== false) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request<T>(path, { ...init, retry: false });
    }
  }

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as Partial<ApiErrorResponse>;
      if (body.message) {
        errorMessage = Array.isArray(body.message)
          ? body.message.join(', ')
          : body.message;
      }
    } catch {
      // keep fallback error message
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getHealth: () => request<HealthResponse>('/health'),

  register: (payload: RegisterPayload) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: LoginPayload) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
      auth: true,
    }),

  getMe: () => request<UserProfile>('/users/me', { auth: true }),

  updateMe: (payload: UpdateProfilePayload) =>
    request<UserProfile>('/users/me', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminListUsers: (params?: { search?: string; role?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.role) qs.set('role', params.role);
    if (params?.status) qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<UserProfile[]>(`/admin/users${suffix}`, { auth: true });
  },

  adminUpdateUserStatus: (id: number, payload: AdminUpdateUserPayload) =>
    request<UserProfile>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getCrops: (params?: { search?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Crop[]>(`/crops${suffix}`);
  },

  adminGetCrops: (params?: { search?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Crop[]>(`/admin/crops${suffix}`, { auth: true });
  },

  adminCreateCrop: (payload: CreateCropPayload) =>
    request<Crop>('/admin/crops', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminUpdateCrop: (id: number, payload: UpdateCropPayload) =>
    request<Crop>(`/admin/crops/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminAddCropUnit: (cropId: number, payload: CreateCropUnitPayload) =>
    request<CropUnit>(`/admin/crops/${cropId}/units`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getMandis: (params?: {
    search?: string;
    city?: string;
    district?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.city) qs.set('city', params.city);
    if (params?.district) qs.set('district', params.district);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Mandi[]>(`/mandis${suffix}`);
  },

  adminGetMandis: (params?: { search?: string; district?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.district) qs.set('district', params.district);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Mandi[]>(`/admin/mandis${suffix}`, { auth: true });
  },

  adminCreateMandi: (payload: CreateMandiPayload) =>
    request<Mandi>('/admin/mandis', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminUpdateMandi: (id: number, payload: UpdateMandiPayload) =>
    request<Mandi>(`/admin/mandis/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
};
