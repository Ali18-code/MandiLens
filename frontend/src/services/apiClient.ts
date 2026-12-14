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

export type PriceObservationStatus =
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'flagged';

export type FreshnessLabel = 'fresh' | 'aging' | 'stale';

export interface MarketPriceObservation {
  id: number;
  cropId: number;
  mandiId: number;
  unitId: number;
  grade: string;
  price: number;
  normalizedPricePerKg: number;
  observedAt: string;
  createdAt: string;
  source: string;
  status: PriceObservationStatus;
  isSampleData: boolean;
  ageDays: number;
  isStale: boolean;
  freshnessLabel: FreshnessLabel;
  reviewNote: string | null;
  reviewedAt: string | null;
  crop: {
    id: number;
    nameEn: string;
    nameUr: string | null;
    category: string;
  };
  mandi: {
    id: number;
    name: string;
    city: string;
    district: string;
  };
  unit: {
    id: number;
    unitCode: string;
    unitLabel: string;
    baseUnitFactor: number;
  };
  enteredBy: {
    id: number;
    name: string;
    role: string;
  };
  reviewedBy: {
    id: number;
    name: string;
    role: string;
  } | null;
}

export interface CreateMarketPricePayload {
  cropId: number;
  mandiId: number;
  unitId: number;
  grade: string;
  price: number;
  observedAt: string;
  source: string;
}

export interface ReviewMarketPricePayload {
  status: 'verified' | 'rejected' | 'flagged';
  reviewNote?: string;
}

export interface WfpSyncResult {
  sourceName: string;
  datasetLastModified: string | null;
  monthsImported: number;
  latestObservedDate: string | null;
  marketsSynced: string[];
  cropsSynced: string[];
  insertedCount: number;
  skippedExistingCount: number;
}

export interface CsvImportResult {
  importedCount: number;
  skippedCount: number;
  errors: string[];
}

export interface AutoSyncStatus {
  enabled: boolean;
  intervalHours: number;
  isRunning: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
  lastResult: WfpSyncResult | null;
}

export interface CompareMarketsPayload {
  cropId: number;
  quantity: number;
  unitCode: string;
  origin: {
    district: string;
  };
  grade?: string;
  mandiIds?: number[];
  commissionPercent?: number;
  loadingUnloadingCost?: number;
  packagingCost?: number;
  additionalCosts?: number;
  transportRatePerKm?: number;
  maundKgOverride?: number;
  maxAgeDays?: number;
  includeUnverified?: boolean;
  mandiCostOverrides?: Array<{
    mandiId: number;
    transportCost?: number;
    distanceKm?: number;
  }>;
}

export interface RankedMarketResult {
  rank: number;
  mandiId: number;
  mandiName: string;
  city: string;
  district: string;
  grade: string;
  originalPrice: number;
  originalUnitCode: string;
  originalUnitLabel: string;
  pricePerUnit: number;
  normalizedPricePerKg: number;
  unitConversionNote: string;
  grossValue: number;
  distanceKm: number | null;
  transportCost: number | null;
  transportCostKnown: boolean;
  transportCostSource: string;
  commissionPercent: number;
  commissionCost: number;
  loadingUnloadingCost: number;
  packagingCost: number;
  otherCosts: number;
  totalSellingCosts: number;
  netProceeds: number;
  priceObservedAt: string;
  ageDays: number;
  isStale: boolean;
  source: string;
  verificationStatus: PriceObservationStatus;
  warnings: string[];
  explanation: string;
  suitability: {
    score: number;
    weights: {
      netProceeds: number;
      freshness: number;
      transportConfidence: number;
      verification: number;
    };
    note: string;
  };
}

export interface EstimateCostsPayload {
  quantity: number;
  pricePerUnit: number;
  distanceKm?: number;
  transportCost?: number;
  transportRatePerKm?: number;
  commissionPercent?: number;
  loadingUnloadingCost?: number;
  packagingCost?: number;
  additionalCosts?: number;
}

export interface EstimateCostsResponse {
  currency: 'PKR';
  grossValue: number;
  transportCost: number | null;
  transportCostKnown: boolean;
  transportCostSource: string;
  commissionPercent: number;
  commissionCost: number;
  loadingUnloadingCost: number;
  packagingCost: number;
  otherCosts: number;
  totalSellingCosts: number;
  estimatedNetProceeds: number;
  disclaimer: string;
}

export type ListingStatus = 'draft' | 'published' | 'paused' | 'closed';
export type OfferStatus =
  | 'submitted'
  | 'countered'
  | 'accepted'
  | 'completed'
  | 'rejected'
  | 'withdrawn'
  | 'expired';

export interface CropListing {
  id: number;
  farmerId: number;
  cropId: number;
  unitId: number;
  quantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  grade: string;
  expectedPrice: number;
  location: string;
  availableFrom: string | null;
  description: string | null;
  photoUrls?: string[];
  viewCount: number;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
  crop: {
    id: number;
    nameEn: string;
    nameUr: string | null;
    category: string;
  };
  unit: {
    id: number;
    unitCode: string;
    unitLabel: string;
    baseUnitFactor: number;
  };
  farmer: {
    id: number;
    name: string;
    district: string | null;
    farmName: string | null;
    verificationStatus: string;
    phone: string | null;
  };
  offerCount?: number;
}

export interface CreateListingPayload {
  cropId: number;
  unitId: number;
  quantity: number;
  grade: string;
  expectedPrice: number;
  location: string;
  availableFrom?: string;
  description?: string;
  photoUrls?: string[];
  status?: 'draft' | 'published';
}

export function resolveUploadUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

export interface OfferEventItem {
  id: number;
  oldStatus: string | null;
  newStatus: string;
  offeredPrice: number | null;
  quantity: number | null;
  note: string | null;
  createdAt: string;
  actor: {
    id: number;
    name: string;
    role: string;
  };
}

export interface OfferItem {
  id: number;
  listingId: number;
  buyerId: number;
  quantity: number;
  offeredPrice: number;
  totalValue: number;
  validUntil: string;
  note: string | null;
  status: OfferStatus;
  lastActionById: number;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  listing: {
    id: number;
    farmerId: number;
    farmerName: string;
    cropNameEn: string;
    cropNameUr: string | null;
    unitCode: string;
    unitLabel: string;
    grade: string;
    expectedPrice: number;
    availableQuantity: number;
    location: string;
    status: ListingStatus;
  };
  buyer: {
    id: number;
    name: string;
    businessName: string | null;
    district: string | null;
    verificationStatus: string;
    phone: string | null;
  };
  events: OfferEventItem[];
}

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  unreadCount: number;
  items: NotificationItem[];
}

export interface AdminOverviewResponse {
  metrics: {
    totalUsers: number;
    activeFarmers?: number;
    activeBuyers?: number;
    activeCrops: number;
    activeMandis: number;
    activeListings: number;
    totalOffers: number;
    completedOffers?: number;
    openDisputes?: number;
    pendingPriceReviews: number;
    flaggedPriceReviews: number;
    verifiedPrices: number;
    staleVerifiedPrices: number;
    avgOfferResponseHours?: number | null;
  };
  mostListedCrops?: Array<{ cropName: string; count: number }>;
  mostActiveMandis?: Array<{ mandiName: string; observations: number }>;
  recentAuditLogs: Array<{
    id: number;
    action: string;
    entityType: string;
    entityId: number | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    actor: { id: number; name: string; role: string } | null;
  }>;
}

export interface FarmerSummaryResponse {
  totalListings: number;
  publishedListings: number;
  totalViews: number;
  totalOffersReceived: number;
  acceptedOffersCount: number;
  completedOffersCount?: number;
  acceptedOffersTotalPkr: number;
  inventoryLotsCount?: number;
  inventoryRemainingCount?: number;
  cropPerformance?: Array<{
    cropName: string;
    unitCode: string;
    deals: number;
    totalQty: number;
    totalRevenuePkr: number;
    avgPricePerUnit: number;
  }>;
}

export interface BuyerSummaryResponse {
  totalOffersSubmitted: number;
  activeOffersCount: number;
  acceptedOffersCount: number;
  completedOffersCount: number;
  totalSpendPkr: number;
  cropPurchases: Array<{
    cropName: string;
    unitCode: string;
    deals: number;
    totalQty: number;
    totalSpendPkr: number;
    avgPricePerUnit: number;
  }>;
  topSuppliers: Array<{
    farmerName: string;
    deals: number;
    totalSpendPkr: number;
  }>;
}

export interface SupplyDemandItem {
  cropId: number;
  cropNameEn: string;
  cropNameUr: string | null;
  activeListings: number;
  availableSupplyKg: number;
  availableSupplyMaunds: number;
  openBuyerOffers: number;
  requestedDemandKg: number;
  requestedDemandMaunds: number;
  demandToSupplyRatio: number;
  signal: 'High Demand' | 'Balanced' | 'High Supply';
}

export interface DataQualityReport {
  summary: {
    totalObservations: number;
    duplicateGroups: number;
    priceAnomalies: number;
    staleVerifiedCount: number;
    mandisWithData: number;
    mandisMissingUpdatesCount: number;
  };
  duplicates: Array<{ key: string; observationIds: number[]; count: number }>;
  anomalies: Array<{
    observationId: number;
    crop: string;
    mandi: string;
    pricePerKg: number;
    medianPerKg: number;
    deviationPct: number;
    status: string;
  }>;
  mandisMissingUpdates: Array<{ id: number; name: string; city: string }>;
}

export interface TrustScoreResponse {
  userId: number;
  userName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  score: number;
  tier: 'High Trust' | 'Standard' | 'Needs Attention';
  completedTransactions: number;
  reviewCount: number;
  averageRating: number | null;
  openDisputes: number;
  factors: Array<{ label: string; points: number; detail: string }>;
}

export interface UserReviewItem {
  id: number;
  offerId: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  reviewer: { id: number; name: string; role: string };
}

export type DisputeStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export interface DisputeReportItem {
  id: number;
  targetType: 'listing' | 'offer' | 'user';
  targetId: number;
  reason: string;
  details: string | null;
  status: DisputeStatus;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: { id: number; name: string; role: string };
  resolvedBy: { id: number; name: string } | null;
}

export interface FarmInventoryItem {
  id: number;
  cropId: number;
  unitId: number;
  grade: string;
  totalQuantity: number;
  soldQuantity: number;
  remainingQuantity: number;
  harvestDate: string | null;
  expectedSellDate: string | null;
  storageNote: string | null;
  updatedAt: string;
  crop: { id: number; nameEn: string; nameUr: string | null };
  unit: { id: number; unitCode: string; unitLabel: string };
}

export interface CompareMarketsResponse {
  currency: 'PKR';
  crop: {
    id: number;
    nameEn: string;
    nameUr: string | null;
  };
  unit: {
    unitCode: string;
    unitLabel: string;
    baseUnitFactorKg: number;
  };
  quantity: number;
  totalWeightKg: number;
  origin: {
    district: string;
  };
  assumptions: {
    commissionPercent: number;
    loadingUnloadingCost: number;
    packagingCost: number;
    additionalCosts: number;
    transportRatePerKm: number;
    maxAgeDays: number | null;
    includeUnverified: boolean;
    disclaimer: string;
  };
  warnings: string[];
  results: RankedMarketResult[];
  excludedMandis: Array<{
    mandiId: number;
    mandiName: string;
    city: string;
    reason: string;
  }>;
  statusMessage: string;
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

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  forgotPassword: (identifier: string) =>
    request<{ message: string; expiresInMinutes: number; demoResetCode?: string }>(
      '/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      },
    ),

  resetPassword: (payload: {
    identifier: string;
    code: string;
    newPassword: string;
  }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSavedItems: (kind?: 'comparison' | 'buyer_search') =>
    request<UserSavedItem[]>(
      `/users/saved-items${kind ? `?kind=${kind}` : ''}`,
      { auth: true },
    ),

  createSavedItem: (payload: {
    kind: 'comparison' | 'buyer_search';
    label: string;
    payload: Record<string, unknown>;
  }) =>
    request<UserSavedItem>('/users/saved-items', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  deleteSavedItem: (id: number) =>
    request<{ deleted: true }>(`/users/saved-items/${id}`, {
      method: 'DELETE',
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

  getMarketPrices: (params?: {
    cropId?: number;
    mandiId?: number;
    grade?: string;
    status?: PriceObservationStatus;
    fromDate?: string;
    toDate?: string;
    latestOnly?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.cropId) qs.set('cropId', String(params.cropId));
    if (params?.mandiId) qs.set('mandiId', String(params.mandiId));
    if (params?.grade) qs.set('grade', params.grade);
    if (params?.status) qs.set('status', params.status);
    if (params?.fromDate) qs.set('fromDate', params.fromDate);
    if (params?.toDate) qs.set('toDate', params.toDate);
    if (params?.latestOnly) qs.set('latestOnly', 'true');
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<MarketPriceObservation[]>(`/market-prices${suffix}`);
  },

  getMarketPriceHistory: (params: {
    cropId: number;
    mandiId?: number;
    grade?: string;
    includeUnverified?: boolean;
  }) => {
    const qs = new URLSearchParams({ cropId: String(params.cropId) });
    if (params.mandiId) qs.set('mandiId', String(params.mandiId));
    if (params.grade) qs.set('grade', params.grade);
    if (params.includeUnverified) qs.set('includeUnverified', 'true');
    return request<MarketPriceObservation[]>(
      `/market-prices/history?${qs.toString()}`,
    );
  },

  reporterListPrices: () =>
    request<MarketPriceObservation[]>('/reporter/market-prices', {
      auth: true,
    }),

  reporterSubmitPrice: (payload: CreateMarketPricePayload) =>
    request<MarketPriceObservation>('/reporter/market-prices', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminListPrices: (params?: { status?: PriceObservationStatus }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<MarketPriceObservation[]>(`/admin/market-prices${suffix}`, {
      auth: true,
    });
  },

  adminReviewPrice: (id: number, payload: ReviewMarketPricePayload) =>
    request<MarketPriceObservation>(`/admin/market-prices/${id}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminGetSyncStatus: () =>
    request<AutoSyncStatus>('/admin/market-prices/sync-status', {
      auth: true,
    }),

  adminSyncWfpData: (monthsBack = 14) =>
    request<WfpSyncResult>('/admin/market-prices/sync-wfp', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ monthsBack }),
    }),

  adminImportPriceCsv: (payload: {
    csvText: string;
    defaultSource?: string;
    autoVerify?: boolean;
  }) =>
    request<CsvImportResult>('/admin/market-prices/import-csv', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  compareMarkets: (payload: CompareMarketsPayload) =>
    request<CompareMarketsResponse>('/profit-engine/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  estimateCosts: (payload: EstimateCostsPayload) =>
    request<EstimateCostsResponse>('/profit-engine/estimate-costs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getListings: (params?: {
    cropId?: number;
    location?: string;
    grade?: string;
    minQuantity?: number;
    maxPrice?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.cropId) qs.set('cropId', String(params.cropId));
    if (params?.location) qs.set('location', params.location);
    if (params?.grade) qs.set('grade', params.grade);
    if (params?.minQuantity !== undefined)
      qs.set('minQuantity', String(params.minQuantity));
    if (params?.maxPrice !== undefined)
      qs.set('maxPrice', String(params.maxPrice));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<CropListing[]>(`/listings${suffix}`);
  },

  getMyListings: () => request<CropListing[]>('/listings/my', { auth: true }),

  getListingById: (id: number) => request<CropListing>(`/listings/${id}`),

  createListing: (payload: CreateListingPayload) =>
    request<CropListing>('/listings', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  uploadListingPhoto: (dataUrl: string) =>
    request<{ url: string }>('/listings/upload-photo', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ dataUrl }),
    }),

  updateListing: (
    id: number,
    payload: {
      quantity?: number;
      expectedPrice?: number;
      location?: string;
      description?: string;
      photoUrls?: string[];
    },
  ) =>
    request<CropListing>(`/listings/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  updateListingStatus: (id: number, status: ListingStatus) =>
    request<CropListing>(`/listings/${id}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  submitOffer: (
    listingId: number,
    payload: {
      quantity: number;
      offeredPrice: number;
      validUntil: string;
      note?: string;
    },
  ) =>
    request<OfferItem>(`/listings/${listingId}/offers`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getMyOffers: () => request<OfferItem[]>('/offers/my', { auth: true }),

  respondToOffer: (
    offerId: number,
    payload: {
      action: 'accept' | 'reject' | 'counter' | 'withdraw' | 'complete';
      counterPrice?: number;
      counterQuantity?: number;
      validUntil?: string;
      note?: string;
    },
  ) =>
    request<OfferItem>(`/offers/${offerId}/respond`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getNotifications: () =>
    request<NotificationsResponse>('/notifications', { auth: true }),

  markNotificationRead: (id: number) =>
    request<{ id: number; readAt: string }>(`/notifications/${id}/read`, {
      method: 'PATCH',
      auth: true,
    }),

  markAllNotificationsRead: () =>
    request<{ message: string }>('/notifications/read-all', {
      method: 'PATCH',
      auth: true,
    }),

  getAdminOverview: () =>
    request<AdminOverviewResponse>('/admin/reports/overview', { auth: true }),

  getFarmerSummary: () =>
    request<FarmerSummaryResponse>('/reports/farmer-summary', { auth: true }),

  getPriceAlerts: () =>
    request<PriceAlertItem[]>('/price-alerts', { auth: true }),

  createPriceAlert: (payload: CreatePriceAlertPayload) =>
    request<PriceAlertItem>('/price-alerts', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  togglePriceAlert: (id: number) =>
    request<PriceAlertItem>(`/price-alerts/${id}/toggle`, {
      method: 'PATCH',
      auth: true,
    }),

  deletePriceAlert: (id: number) =>
    request<{ deleted: true }>(`/price-alerts/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  getWeatherAdvisory: (city: string) =>
    request<CityWeatherAdvisory>(
      `/weather?city=${encodeURIComponent(city.trim() || 'Lahore')}`,
    ),

  getAdminDataQuality: () =>
    request<DataQualityReport>('/admin/reports/data-quality', { auth: true }),

  getBuyerSummary: () =>
    request<BuyerSummaryResponse>('/reports/buyer-summary', { auth: true }),

  getSupplyDemand: () => request<SupplyDemandItem[]>('/reports/supply-demand'),

  adminListListings: () =>
    request<CropListing[]>('/listings/admin/all', { auth: true }),

  adminModerateListingStatus: (id: number, status: ListingStatus) =>
    request<CropListing>(`/listings/admin/${id}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  getTrustScore: (userId: number) =>
    request<TrustScoreResponse>(`/trust/score/${userId}`),

  getUserReviews: (userId: number) =>
    request<UserReviewItem[]>(`/trust/reviews/${userId}`),

  createReview: (payload: { offerId: number; rating: number; comment?: string }) =>
    request<UserReviewItem>('/trust/reviews', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  createDispute: (payload: {
    targetType: 'listing' | 'offer' | 'user';
    targetId: number;
    reason: string;
    details?: string;
  }) =>
    request<DisputeReportItem>('/trust/disputes', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getMyDisputes: () =>
    request<DisputeReportItem[]>('/trust/disputes/my', { auth: true }),

  adminListDisputes: (status?: DisputeStatus) =>
    request<DisputeReportItem[]>(
      `/admin/trust/disputes${status ? `?status=${status}` : ''}`,
      { auth: true },
    ),

  adminUpdateDispute: (
    id: number,
    payload: { status: DisputeStatus; adminNote?: string },
  ) =>
    request<DisputeReportItem>(`/admin/trust/disputes/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getInventory: () =>
    request<FarmInventoryItem[]>('/inventory', { auth: true }),

  createInventoryItem: (payload: {
    cropId: number;
    unitId: number;
    grade?: string;
    totalQuantity: number;
    soldQuantity?: number;
    harvestDate?: string;
    expectedSellDate?: string;
    storageNote?: string;
  }) =>
    request<FarmInventoryItem>('/inventory', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  updateInventoryItem: (
    id: number,
    payload: {
      grade?: string;
      totalQuantity?: number;
      soldQuantity?: number;
      harvestDate?: string;
      expectedSellDate?: string;
      storageNote?: string;
    },
  ) =>
    request<FarmInventoryItem>(`/inventory/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  deleteInventoryItem: (id: number) =>
    request<{ deleted: true; id: number }>(`/inventory/${id}`, {
      method: 'DELETE',
      auth: true,
    }),
};

export interface UserSavedItem {
  id: number;
  kind: 'comparison' | 'buyer_search';
  label: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface PriceAlertItem {
  id: number;
  cropId: number;
  cropNameEn: string;
  cropNameUr: string | null;
  mandiId: number | null;
  mandiName: string | null;
  mandiCity: string | null;
  conditionType: 'above' | 'below';
  unitCode: 'kg' | 'maund';
  targetPrice: number;
  targetPricePerKg: number;
  active: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
  triggeredNow?: boolean;
}

export interface CreatePriceAlertPayload {
  cropId: number;
  mandiId?: number;
  conditionType: 'above' | 'below';
  unitCode: 'kg' | 'maund';
  targetPrice: number;
}

export interface WeatherForecastDay {
  date: string;
  weatherCode: number;
  conditionEn: string;
  conditionUr: string;
  tempMaxC: number;
  tempMinC: number;
  rainProbabilityPct: number;
  rainMm: number;
}

export interface CityWeatherAdvisory {
  city: string;
  latitude: number;
  longitude: number;
  available: boolean;
  source: string;
  fetchedAt: string;
  current: {
    tempC: number;
    humidityPct: number;
    windKmh: number;
    precipitationMm: number;
    weatherCode: number;
    conditionEn: string;
    conditionUr: string;
  } | null;
  forecast: WeatherForecastDay[];
  advisory: {
    level: 'clear' | 'caution' | 'rain_alert';
    titleEn: string;
    titleUr: string;
    detailEn: string;
    detailUr: string;
  };
}
