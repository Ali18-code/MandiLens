import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AdminModerationPanel } from '../features/admin/AdminModerationPanel';
import { useAuth } from '../features/auth/AuthContext';
import { FarmInventoryPanel } from '../features/inventory/FarmInventoryPanel';
import { useI18n } from '../i18n/I18nContext';
import {
  BuyerMarketplacePanel,
  FarmerMarketplacePanel,
} from '../features/listings/MarketplaceDashboardPanels';
import {
  apiClient,
  type AdminOverviewResponse,
  type AutoSyncStatus,
  type Crop,
  type FarmerSummaryResponse,
  type HealthResponse,
  type Mandi,
  type MarketPriceObservation,
  type PriceObservationStatus,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type VerificationStatus,
} from '../services/apiClient';

type AdminTab =
  | 'overview'
  | 'prices'
  | 'moderation'
  | 'users'
  | 'crops'
  | 'mandis';

function priceStatusClass(status: PriceObservationStatus): string {
  switch (status) {
    case 'verified':
      return 'bg-agri-100 text-agri-800';
    case 'pending':
      return 'bg-gold-100 text-gold-600';
    case 'flagged':
      return 'bg-amber-100 text-amber-800';
    case 'rejected':
      return 'bg-red-100 text-red-700';
  }
}

function defaultDateTimeLocal(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function RoleDashboardPage({ role }: { role: UserRole }) {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [sysHealth, setSysHealth] = useState<HealthResponse | null>(null);

  const localizedTitle =
    role === 'farmer'
      ? t('dashFarmerTitle')
      : role === 'buyer'
        ? t('dashBuyerTitle')
        : role === 'reporter'
          ? t('dashReporterTitle')
          : t('dashAdminTitle');

  const localizedSubtitle =
    role === 'farmer'
      ? t('dashFarmerSubtitle')
      : role === 'buyer'
        ? t('dashBuyerSubtitle')
        : role === 'reporter'
          ? t('dashReporterSubtitle')
          : t('dashAdminSubtitle');

  const localizedRole =
    role === 'farmer'
      ? t('roleFarmer')
      : role === 'buyer'
        ? t('roleBuyer')
        : role === 'reporter'
          ? t('roleReporter')
          : t('roleAdmin');

  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [adminOverview, setAdminOverview] =
    useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [farmerSummary, setFarmerSummary] =
    useState<FarmerSummaryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Admin Users state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Catalog state (used by Admin & Reporter)
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [loadingCrops, setLoadingCrops] = useState(false);
  const [loadingMandis, setLoadingMandis] = useState(false);

  // Admin Crops form
  const [cropNameEn, setCropNameEn] = useState('');
  const [cropNameUr, setCropNameUr] = useState('');
  const [cropCategory, setCropCategory] = useState('Grains');
  const [unitCropId, setUnitCropId] = useState<number | ''>('');
  const [unitCode, setUnitCode] = useState('');
  const [unitLabel, setUnitLabel] = useState('');
  const [unitFactor, setUnitFactor] = useState('');

  // Admin Mandis form
  const [mandiName, setMandiName] = useState('');
  const [mandiCity, setMandiCity] = useState('');
  const [mandiDistrict, setMandiDistrict] = useState('');
  const [mandiAddress, setMandiAddress] = useState('');

  // Reporter submission form & list
  const [repCropId, setRepCropId] = useState<number | ''>('');
  const [repMandiId, setRepMandiId] = useState<number | ''>('');
  const [repUnitId, setRepUnitId] = useState<number | ''>('');
  const [repGrade, setRepGrade] = useState('A');
  const [repPrice, setRepPrice] = useState('');
  const [repObservedAt, setRepObservedAt] = useState(defaultDateTimeLocal);
  const [repSource, setRepSource] = useState('');
  const [repSubmissions, setRepSubmissions] = useState<
    MarketPriceObservation[]
  >([]);
  const [loadingRepSubmissions, setLoadingRepSubmissions] = useState(false);

  // Admin Price Verification state
  const [adminPrices, setAdminPrices] = useState<MarketPriceObservation[]>([]);
  const [priceFilter, setPriceFilter] = useState<'' | PriceObservationStatus>(
    '',
  );
  const [loadingAdminPrices, setLoadingAdminPrices] = useState(false);
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [syncingWfp, setSyncingWfp] = useState(false);
  const [syncStatus, setSyncStatus] = useState<AutoSyncStatus | null>(null);
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [csvText, setCsvText] = useState(
    'crop,mandi,city,district,unit,grade,price,observed_at,source\nWheat,Ghalla Mandi Faisalabad,Faisalabad,Faisalabad,maund,A,3100,2026-12-03,AMIS Punjab Daily Bulletin',
  );
  const [importingCsv, setImportingCsv] = useState(false);

  const fetchAdminOverview = useCallback(async () => {
    setLoadingOverview(true);
    setError(null);
    try {
      const [data, healthData] = await Promise.all([
        apiClient.getAdminOverview(),
        apiClient.getHealth().catch(() => null),
      ]);
      setAdminOverview(data);
      setSysHealth(healthData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load admin overview.',
      );
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const fetchUsers = useCallback(async (searchTerm = '') => {
    setLoadingUsers(true);
    setError(null);
    try {
      const data = await apiClient.adminListUsers({
        search: searchTerm || undefined,
      });
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const fetchAdminCrops = useCallback(async () => {
    setLoadingCrops(true);
    setError(null);
    try {
      const data = await apiClient.adminGetCrops();
      setCrops(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load crops.');
    } finally {
      setLoadingCrops(false);
    }
  }, []);

  const fetchAdminMandis = useCallback(async () => {
    setLoadingMandis(true);
    setError(null);
    try {
      const data = await apiClient.adminGetMandis();
      setMandis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load mandis.');
    } finally {
      setLoadingMandis(false);
    }
  }, []);

  const fetchAdminPrices = useCallback(
    async (statusFilter: '' | PriceObservationStatus = priceFilter) => {
      setLoadingAdminPrices(true);
      setError(null);
      try {
        const [data, status] = await Promise.all([
          apiClient.adminListPrices({
            status: statusFilter || undefined,
          }),
          apiClient.adminGetSyncStatus().catch(() => null),
        ]);
        setAdminPrices(data);
        setSyncStatus(status);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load price observations.',
        );
      } finally {
        setLoadingAdminPrices(false);
      }
    },
    [priceFilter],
  );

  const fetchReporterData = useCallback(async () => {
    setLoadingRepSubmissions(true);
    setError(null);
    try {
      const [cropsData, mandisData, submissions] = await Promise.all([
        apiClient.getCrops(),
        apiClient.getMandis(),
        apiClient.reporterListPrices(),
      ]);
      setCrops(cropsData);
      setMandis(mandisData);
      setRepSubmissions(submissions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load reporter data.',
      );
    } finally {
      setLoadingRepSubmissions(false);
    }
  }, []);

  useEffect(() => {
    if (role === 'farmer') {
      void apiClient
        .getFarmerSummary()
        .then(setFarmerSummary)
        .catch(() => {
          // non-blocking
        });
      return;
    }
    if (role === 'reporter') {
      void fetchReporterData();
      return;
    }
    if (role !== 'admin') return;
    if (adminTab === 'overview') void fetchAdminOverview();
    if (adminTab === 'users') void fetchUsers();
    if (adminTab === 'prices') void fetchAdminPrices(priceFilter);
    if (adminTab === 'crops') void fetchAdminCrops();
    if (adminTab === 'mandis') void fetchAdminMandis();
  }, [
    role,
    adminTab,
    priceFilter,
    fetchAdminOverview,
    fetchUsers,
    fetchAdminPrices,
    fetchAdminCrops,
    fetchAdminMandis,
    fetchReporterData,
  ]);

  const selectedReporterCrop = crops.find((c) => c.id === Number(repCropId));

  const handleReporterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!repCropId || !repMandiId || !repUnitId) return;
    setError(null);
    setNotice(null);
    try {
      const created = await apiClient.reporterSubmitPrice({
        cropId: Number(repCropId),
        mandiId: Number(repMandiId),
        unitId: Number(repUnitId),
        grade: repGrade.trim(),
        price: Number(repPrice),
        observedAt: new Date(repObservedAt).toISOString(),
        source: repSource.trim(),
      });
      setRepPrice('');
      setRepSource('');
      setRepObservedAt(defaultDateTimeLocal());
      setNotice(
        created.status === 'flagged'
          ? `Observation submitted and auto-flagged for review: ${created.reviewNote ?? ''}`
          : 'Price observation submitted for administrator verification.',
      );
      const updated = await apiClient.reporterListPrices();
      setRepSubmissions(updated);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit price observation.',
      );
    }
  };

  const handleAdminReviewPrice = async (
    id: number,
    status: 'verified' | 'flagged' | 'rejected',
  ) => {
    setError(null);
    setNotice(null);
    const note = reviewNotes[id]?.trim() || '';
    if ((status === 'flagged' || status === 'rejected') && !note) {
      setError('Please enter a review reason before flagging or rejecting.');
      return;
    }
    try {
      const updated = await apiClient.adminReviewPrice(id, {
        status,
        reviewNote: note || undefined,
      });
      setAdminPrices((prev) =>
        prev.map((row) => (row.id === id ? updated : row)),
      );
      setNotice(`Observation #${id} marked as ${status} (audit logged).`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to review observation.',
      );
    }
  };

  const handleSyncWfp = async () => {
    setSyncingWfp(true);
    setError(null);
    setNotice(null);
    try {
      const result = await apiClient.adminSyncWfpData(14);
      setNotice(
        `Synced ${result.sourceName}: +${result.insertedCount} new verified real prices (${result.skippedExistingCount} already up to date), latest date ${result.latestObservedDate ?? 'n/a'} across ${result.marketsSynced.join(', ')}.`,
      );
      await fetchAdminPrices(priceFilter);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sync real UN WFP / HDX data.',
      );
    } finally {
      setSyncingWfp(false);
    }
  };

  const handleImportCsv = async (e: FormEvent) => {
    e.preventDefault();
    setImportingCsv(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.adminImportPriceCsv({
        csvText,
        defaultSource: 'AMIS / Market Committee Daily Bulletin',
        autoVerify: true,
      });
      setNotice(
        `CSV import complete: ${res.importedCount} imported, ${res.skippedCount} skipped.${res.errors.length > 0 ? ` Errors: ${res.errors.slice(0, 3).join(' | ')}` : ''}`,
      );
      await fetchAdminPrices(priceFilter);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to import CSV prices.',
      );
    } finally {
      setImportingCsv(false);
    }
  };

  const handleAdminUserUpdate = async (
    targetId: number,
    patch: {
      status?: UserStatus;
      verificationStatus?: VerificationStatus;
      role?: UserRole;
    },
  ) => {
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.adminUpdateUserStatus(targetId, patch);
      setUsers((prev) => prev.map((u) => (u.id === targetId ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user.');
    }
  };

  const handleCreateCrop = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiClient.adminCreateCrop({
        nameEn: cropNameEn.trim(),
        nameUr: cropNameUr.trim() || undefined,
        category: cropCategory.trim(),
      });
      setCropNameEn('');
      setCropNameUr('');
      setNotice('Crop created with default kg and maund (40 kg) units.');
      await fetchAdminCrops();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create crop.');
    }
  };

  const handleToggleCrop = async (crop: Crop) => {
    setError(null);
    try {
      const updated = await apiClient.adminUpdateCrop(crop.id, {
        active: !crop.active,
      });
      setCrops((prev) => prev.map((c) => (c.id === crop.id ? updated : c)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update crop.');
    }
  };

  const handleAddUnit = async (e: FormEvent) => {
    e.preventDefault();
    if (!unitCropId) return;
    setError(null);
    setNotice(null);
    try {
      await apiClient.adminAddCropUnit(Number(unitCropId), {
        unitCode: unitCode.trim(),
        unitLabel: unitLabel.trim(),
        baseUnitFactor: Number(unitFactor),
      });
      setUnitCode('');
      setUnitLabel('');
      setUnitFactor('');
      setNotice('Sale unit added to crop.');
      await fetchAdminCrops();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add crop unit.');
    }
  };

  const handleCreateMandi = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiClient.adminCreateMandi({
        name: mandiName.trim(),
        city: mandiCity.trim(),
        district: mandiDistrict.trim(),
        address: mandiAddress.trim() || undefined,
      });
      setMandiName('');
      setMandiCity('');
      setMandiDistrict('');
      setMandiAddress('');
      setNotice('Mandi created successfully.');
      await fetchAdminMandis();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create mandi.');
    }
  };

  const handleToggleMandi = async (mandi: Mandi) => {
    setError(null);
    try {
      const updated = await apiClient.adminUpdateMandi(mandi.id, {
        active: !mandi.active,
      });
      setMandis((prev) => prev.map((m) => (m.id === mandi.id ? updated : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update mandi.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-agri-100 px-3 py-1 text-xs font-semibold text-agri-800">
              {localizedRole} {t('dashWorkspace')}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-ink">
              {localizedTitle}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
              {localizedSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/compare"
              className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
            >
              {t('navCompare')}
            </Link>
            <Link
              to="/market-prices"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              {t('navPrices')}
            </Link>
            <Link
              to="/directory"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              {t('navDirectory')}
            </Link>
            <Link
              to="/profile"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              {t('btnEditProfile')}
            </Link>
          </div>
        </div>
      </section>

      {role === 'farmer' && farmerSummary && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase text-ink-muted">
              {t('dashMyListings')}
            </p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {farmerSummary.totalListings}
            </p>
            <p className="text-xs text-agri-700">
              {farmerSummary.publishedListings} published
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase text-ink-muted">
              {t('dashListingViews')}
            </p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {farmerSummary.totalViews}
            </p>
            <p className="text-xs text-ink-muted">{t('mktViews')}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase text-ink-muted">
              {t('dashOffersReceived')}
            </p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {farmerSummary.totalOffersReceived}
            </p>
            <p className="text-xs text-agri-700">
              {farmerSummary.acceptedOffersCount} accepted
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase text-ink-muted">
              {t('dashAcceptedTotal')}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-agri-800">
              <span dir="ltr">
                PKR {farmerSummary.acceptedOffersTotalPkr.toLocaleString()}
              </span>
            </p>
            <p className="text-xs text-ink-muted">{t('mktTotalReserved')}</p>
          </div>
        </section>
      )}

      {role === 'farmer' &&
        farmerSummary?.cropPerformance &&
        farmerSummary.cropPerformance.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-ink">
              {lang === 'ur'
                ? 'فصل کے لحاظ سے فروخت کی کارکردگی'
                : 'Crop-Wise Selling Performance'}
            </h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-start text-xs">
                <thead className="border-b border-slate-200 bg-surface/80 text-[11px] font-semibold uppercase text-ink-muted">
                  <tr>
                    <th className="px-3 py-2 text-start">
                      {lang === 'ur' ? 'فصل' : 'Crop'}
                    </th>
                    <th className="px-3 py-2 text-end">
                      {lang === 'ur' ? 'سودے' : 'Deals'}
                    </th>
                    <th className="px-3 py-2 text-end">
                      {lang === 'ur' ? 'کل مقدار' : 'Total Qty'}
                    </th>
                    <th className="px-3 py-2 text-end">
                      {lang === 'ur' ? 'اوسط قیمت' : 'Avg Price'}
                    </th>
                    <th className="px-3 py-2 text-end">
                      {lang === 'ur' ? 'کل آمدنی' : 'Total Value'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {farmerSummary.cropPerformance.map((cp) => (
                    <tr key={`${cp.cropName}-${cp.unitCode}`}>
                      <td className="px-3 py-2 font-semibold text-ink">
                        {cp.cropName}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {cp.deals}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        <span dir="ltr">
                          {cp.totalQty} {cp.unitCode}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-ink-muted">
                        <span dir="ltr">
                          PKR {cp.avgPricePerUnit.toLocaleString()}/{cp.unitCode}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-end font-bold tabular-nums text-agri-800">
                        <span dir="ltr">
                          PKR {cp.totalRevenuePkr.toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

      {role === 'farmer' && <FarmerMarketplacePanel />}
      {role === 'farmer' && <FarmInventoryPanel />}
      {role === 'buyer' && <BuyerMarketplacePanel />}

      {role === 'reporter' && (
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              {t('dashSubmitObsTitle')}
            </h2>
            <p className="text-sm text-ink-muted">
              {lang === 'ur'
                ? 'نئی قیمتیں زیر التوا (یا غیر معمولی اتار چڑھاؤ پر فلیگ) کے طور پر درج ہوتی ہیں جب تک ایڈمن ان کی تصدیق نہ کرے۔'
                : 'New observations enter as pending (or flagged if an unusual swing is detected) until an administrator verifies them.'}
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
              {notice}
            </div>
          )}

          <form
            onSubmit={(e) => void handleReporterSubmit(e)}
            className="grid items-end gap-4 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur' ? 'منڈی' : 'Mandi'}
              </label>
              <select
                required
                value={repMandiId}
                onChange={(e) =>
                  setRepMandiId(e.target.value ? Number(e.target.value) : '')
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">
                  {lang === 'ur' ? 'منڈی منتخب کریں...' : 'Select mandi...'}
                </option>
                {mandis.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur' ? 'فصل' : 'Crop'}
              </label>
              <select
                required
                value={repCropId}
                onChange={(e) => {
                  setRepCropId(e.target.value ? Number(e.target.value) : '');
                  setRepUnitId('');
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">
                  {lang === 'ur' ? 'فصل منتخب کریں...' : 'Select crop...'}
                </option>
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ur' && c.nameUr ? `${c.nameUr} (${c.nameEn})` : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur' ? 'فروخت کی اکائی' : 'Sale Unit'}
              </label>
              <select
                required
                disabled={!selectedReporterCrop}
                value={repUnitId}
                onChange={(e) =>
                  setRepUnitId(e.target.value ? Number(e.target.value) : '')
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="">
                  {lang === 'ur' ? 'اکائی منتخب کریں...' : 'Select unit...'}
                </option>
                {selectedReporterCrop?.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unitLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur' ? 'گریڈ' : 'Grade'}
              </label>
              <input
                type="text"
                required
                value={repGrade}
                onChange={(e) => setRepGrade(e.target.value)}
                placeholder="A, B, Super, Standard"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur' ? 'قیمت (روپے)' : 'Price (PKR)'}
              </label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={repPrice}
                onChange={(e) => setRepPrice(e.target.value)}
                placeholder="2950"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur' ? 'مشاہدے کی تاریخ اور وقت' : 'Observed Date & Time'}
              </label>
              <input
                type="datetime-local"
                required
                value={repObservedAt}
                onChange={(e) => setRepObservedAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink">
                {lang === 'ur'
                  ? 'ذریعہ (کہاں اور کیسے مشاہدہ کیا گیا)'
                  : 'Source (where & how observed)'}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  required
                  minLength={3}
                  value={repSource}
                  onChange={(e) => setRepSource(e.target.value)}
                  placeholder={
                    lang === 'ur'
                      ? 'مثلاً غلہ منڈی گیٹ 2 پر براہ راست دورہ'
                      : 'e.g. In-person visit at Ghalla Mandi Gate 2'
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                >
                  {lang === 'ur' ? 'جمع کریں' : 'Submit'}
                </button>
              </div>
            </div>
          </form>

          <div>
            <h3 className="text-base font-semibold text-ink">
              {lang === 'ur'
                ? `میری جمع شدہ قیمتیں (${repSubmissions.length})`
                : `My Submitted Observations (${repSubmissions.length})`}
            </h3>
            {loadingRepSubmissions ? (
              <p className="mt-3 text-sm text-ink-muted">
                {lang === 'ur' ? 'لوڈ ہو رہا ہے...' : 'Loading...'}
              </p>
            ) : repSubmissions.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                {lang === 'ur'
                  ? 'ابھی تک کوئی قیمت جمع نہیں کرائی گئی۔'
                  : 'No observations submitted yet.'}
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-start text-sm">
                  <thead className="border-b border-slate-200 bg-surface/80 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-3 py-2.5 text-start">
                        {lang === 'ur' ? 'فصل اور گریڈ' : 'Crop & Grade'}
                      </th>
                      <th className="px-3 py-2.5 text-start">
                        {lang === 'ur' ? 'منڈی' : 'Mandi'}
                      </th>
                      <th className="px-3 py-2.5 text-end">
                        {lang === 'ur' ? 'قیمت' : 'Price'}
                      </th>
                      <th className="px-3 py-2.5 text-start">
                        {lang === 'ur' ? 'تاریخ' : 'Observed'}
                      </th>
                      <th className="px-3 py-2.5 text-start">
                        {lang === 'ur' ? 'حیثیت' : 'Status'}
                      </th>
                      <th className="px-3 py-2.5 text-start">
                        {lang === 'ur' ? 'جائزہ نوٹ' : 'Review Note'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {repSubmissions.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2.5 font-medium text-ink">
                          {row.crop.nameEn} ({lang === 'ur' ? 'گریڈ' : 'Grade'} {row.grade})
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">
                          {row.mandi.name}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-end font-semibold tabular-nums text-agri-800">
                          <span dir="ltr">
                            PKR {row.price.toLocaleString()} / {row.unit.unitCode}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-ink-muted">
                          <span dir="ltr">
                            {new Date(row.observedAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${priceStatusClass(row.status)}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-ink-muted">
                          {row.reviewNote || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {role === 'admin' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    id: 'overview',
                    label: lang === 'ur' ? 'جائزہ اور آڈٹ' : 'Overview & Audit',
                  },
                  {
                    id: 'prices',
                    label:
                      lang === 'ur' ? 'قیمتوں کی تصدیق' : 'Price Verification',
                  },
                  {
                    id: 'moderation',
                    label:
                      lang === 'ur'
                        ? 'نگرانی اور کوالٹی'
                        : 'Moderation & Quality',
                  },
                  { id: 'users', label: lang === 'ur' ? 'صارفین' : 'Users' },
                  {
                    id: 'crops',
                    label: lang === 'ur' ? 'فصلیں اور اکائیاں' : 'Crops & Units',
                  },
                  { id: 'mandis', label: t('dirMandisTab') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAdminTab(tab.id);
                    setError(null);
                    setNotice(null);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    adminTab === tab.id
                      ? 'bg-agri-800 text-white'
                      : 'bg-slate-100 text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {notice && (
            <div className="mt-4 rounded-lg border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
              {notice}
            </div>
          )}

          {adminTab === 'overview' && (
            <div className="mt-5 space-y-6">
              {loadingOverview || !adminOverview ? (
                <p className="text-sm text-ink-muted">
                  Loading platform metrics...
                </p>
              ) : (
                <>
                  {sysHealth && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-agri-700/25 bg-surface px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 font-bold text-agri-800">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          {t('sysApiStatus')}: {t('sysConnected')}
                        </span>
                        <span dir="ltr" className="text-ink-muted">
                          {sysHealth.database.engine}{' '}
                          {sysHealth.database.version ?? ''} (
                          {sysHealth.database.status})
                        </span>
                      </div>
                      <a
                        href={`${(import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '')}/docs`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-agri-800 hover:underline"
                      >
                        {t('footerApiDocs')} ↗
                      </a>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur' ? 'رجسٹرڈ صارفین' : 'Registered Users'}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-ink">
                        {adminOverview.metrics.totalUsers}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur'
                          ? 'فعال فہرستیں / پیشکشیں'
                          : 'Active Listings / Offers'}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-ink">
                        {adminOverview.metrics.activeListings}{' '}
                        <span className="text-sm font-normal text-ink-muted">
                          / {adminOverview.metrics.totalOffers}{' '}
                          {lang === 'ur' ? 'پیشکشیں' : 'offers'}
                        </span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur'
                          ? 'زیر التوا / فلیگ قیمتیں'
                          : 'Pending / Flagged Prices'}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-amber-800">
                        {adminOverview.metrics.pendingPriceReviews} /{' '}
                        {adminOverview.metrics.flaggedPriceReviews}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur'
                          ? 'تصدیق شدہ قیمتیں (7 دن سے پرانی)'
                          : 'Verified Prices (Stale >7d)'}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-agri-800">
                        {adminOverview.metrics.verifiedPrices}{' '}
                        <span className="text-xs font-normal text-ink-muted">
                          ({adminOverview.metrics.staleVerifiedPrices}{' '}
                          {lang === 'ur' ? 'پرانی' : 'stale'})
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Platform BI Analytics Row */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur'
                          ? 'فعال کسان / خریدار'
                          : 'Active Farmers / Buyers'}
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                        {adminOverview.metrics.activeFarmers ?? 0} /{' '}
                        {adminOverview.metrics.activeBuyers ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur' ? 'مکمل سودے' : 'Completed Transactions'}
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-agri-800">
                        {adminOverview.metrics.completedOffers ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur' ? 'فعال تنازعات' : 'Open Disputes'}
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-red-700">
                        {adminOverview.metrics.openDisputes ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-xs font-medium uppercase text-ink-muted">
                        {lang === 'ur'
                          ? 'اوسط پیشکش جواب وقت'
                          : 'Avg Offer Response Time'}
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                        {adminOverview.metrics.avgOfferResponseHours !== null &&
                        adminOverview.metrics.avgOfferResponseHours !==
                          undefined
                          ? `${adminOverview.metrics.avgOfferResponseHours}h`
                          : '—'}
                      </p>
                    </div>
                  </div>

                  {((adminOverview.mostListedCrops &&
                    adminOverview.mostListedCrops.length > 0) ||
                    (adminOverview.mostActiveMandis &&
                      adminOverview.mostActiveMandis.length > 0)) && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {adminOverview.mostListedCrops &&
                        adminOverview.mostListedCrops.length > 0 && (
                          <div className="rounded-xl border border-slate-200 bg-surface p-4 text-xs">
                            <h3 className="font-bold text-ink">
                              {lang === 'ur'
                                ? 'سب سے زیادہ لسٹ کی گئی فصلیں'
                                : 'Most Listed Crops'}
                            </h3>
                            <ul className="mt-2 space-y-1.5">
                              {adminOverview.mostListedCrops.map((c) => (
                                <li
                                  key={c.cropName}
                                  className="flex justify-between rounded bg-white px-2.5 py-1.5"
                                >
                                  <span className="font-medium text-ink">
                                    {c.cropName}
                                  </span>
                                  <span className="font-bold text-agri-800">
                                    {c.count}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      {adminOverview.mostActiveMandis &&
                        adminOverview.mostActiveMandis.length > 0 && (
                          <div className="rounded-xl border border-slate-200 bg-surface p-4 text-xs">
                            <h3 className="font-bold text-ink">
                              {lang === 'ur'
                                ? 'سب سے زیادہ فعال منڈیاں'
                                : 'Most Active Mandis (Verified Data)'}
                            </h3>
                            <ul className="mt-2 space-y-1.5">
                              {adminOverview.mostActiveMandis.map((m) => (
                                <li
                                  key={m.mandiName}
                                  className="flex justify-between rounded bg-white px-2.5 py-1.5"
                                >
                                  <span className="font-medium text-ink">
                                    {m.mandiName}
                                  </span>
                                  <span className="font-bold text-agri-800">
                                    {m.observations}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}

                  <div>
                    <h2 className="text-base font-bold text-ink">
                      {lang === 'ur'
                        ? `حالیہ آڈٹ لاگ (${adminOverview.recentAuditLogs.length})`
                        : `Recent Audit Log (${adminOverview.recentAuditLogs.length})`}
                    </h2>
                    <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full border-collapse text-start text-xs">
                        <thead className="border-b border-slate-200 bg-surface/80 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                          <tr>
                            <th className="px-3 py-2.5 text-start">
                              {lang === 'ur' ? 'وقت' : 'Timestamp'}
                            </th>
                            <th className="px-3 py-2.5 text-start">
                              {lang === 'ur' ? 'صارف' : 'Actor'}
                            </th>
                            <th className="px-3 py-2.5 text-start">
                              {lang === 'ur' ? 'عمل' : 'Action'}
                            </th>
                            <th className="px-3 py-2.5 text-start">
                              {lang === 'ur' ? 'ریکارڈ' : 'Entity'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {adminOverview.recentAuditLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink-muted">
                                <span dir="ltr">
                                  {new Date(log.createdAt).toLocaleString()}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 font-medium text-ink">
                                {log.actor
                                  ? `${log.actor.name} (${log.actor.role})`
                                  : 'System'}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-agri-800">
                                {log.action}
                              </td>
                              <td className="px-3 py-2.5 text-ink-muted">
                                {log.entityType}
                                {log.entityId ? ` #${log.entityId}` : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {adminTab === 'moderation' && <AdminModerationPanel />}

          {adminTab === 'prices' && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-ink">
                    {lang === 'ur'
                      ? 'قیمتوں کی تصدیق'
                      : 'Price Observation Verification'}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {lang === 'ur'
                      ? 'رپورٹ کردہ قیمتوں کی منظوری، فلیگ یا مستردگی کریں۔ ہر فیصلہ آڈٹ لاگ میں محفوظ ہوتا ہے۔'
                      : 'Approve, flag, or reject reported prices. Every review decision is recorded in the audit log.'}
                  </p>
                  {syncStatus && (
                    <p className="mt-1 text-xs text-agri-700">
                      {lang === 'ur' ? 'آٹو سنک:' : 'Auto-sync:'}{' '}
                      <strong>
                        {syncStatus.enabled
                          ? lang === 'ur'
                            ? `فعال (ہر ${syncStatus.intervalHours} گھنٹے)`
                            : `Active (every ${syncStatus.intervalHours}h)`
                          : lang === 'ur'
                            ? 'غیر فعال'
                            : 'Disabled'}
                      </strong>
                      {syncStatus.nextRunAt && (
                        <>
                          {' '}
                          &middot;{' '}
                          {lang === 'ur'
                            ? 'اگلا روزانہ چیک:'
                            : 'Next daily check:'}{' '}
                          {new Date(syncStatus.nextRunAt).toLocaleString()}
                        </>
                      )}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncingWfp}
                    onClick={() => void handleSyncWfp()}
                    className="rounded-lg bg-agri-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
                  >
                    {syncingWfp
                      ? lang === 'ur'
                        ? 'UN WFP / HDX سنک ہو رہا ہے...'
                        : 'Syncing UN WFP / HDX...'
                      : lang === 'ur'
                        ? 'پاکستان حقیقی ڈیٹا سنک (WFP/HDX)'
                        : 'Sync Real Pakistan Data (WFP/HDX)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCsvImport((prev) => !prev)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    {showCsvImport
                      ? lang === 'ur'
                        ? 'CSV درآمد چھپائیں'
                        : 'Hide CSV Import'
                      : lang === 'ur'
                        ? 'روزانہ CSV درآمد کریں'
                        : 'Import Daily CSV'}
                  </button>
                  <select
                    aria-label="Filter observations by status"
                    value={priceFilter}
                    onChange={(e) =>
                      setPriceFilter(
                        e.target.value as '' | PriceObservationStatus,
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  >
                    <option value="">
                      {lang === 'ur' ? 'تمام حیثیتیں' : 'All Statuses'}
                    </option>
                    <option value="pending">
                      {lang === 'ur' ? 'زیر التوا' : 'Pending'}
                    </option>
                    <option value="flagged">
                      {lang === 'ur' ? 'فلیگ شدہ' : 'Flagged'}
                    </option>
                    <option value="verified">
                      {lang === 'ur' ? 'تصدیق شدہ' : 'Verified'}
                    </option>
                    <option value="rejected">
                      {lang === 'ur' ? 'مسترد شدہ' : 'Rejected'}
                    </option>
                  </select>
                </div>
              </div>

              {showCsvImport && (
                <form
                  onSubmit={(e) => void handleImportCsv(e)}
                  className="space-y-3 rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-ink">
                      Bulk Import Daily Mandi Bulletin CSV (AMIS / Market
                      Committee)
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Required headers:{' '}
                      <code>
                        crop,mandi,city,district,unit,grade,price,observed_at,source
                      </code>
                    </p>
                  </div>
                  <textarea
                    rows={4}
                    required
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs"
                  />
                  <button
                    type="submit"
                    disabled={importingCsv}
                    className="rounded-lg bg-agri-800 px-4 py-2 text-xs font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
                  >
                    {importingCsv ? 'Importing...' : 'Import Verified Prices'}
                  </button>
                </form>
              )}

              {loadingAdminPrices ? (
                <p className="py-4 text-sm text-ink-muted">
                  Loading price observations...
                </p>
              ) : adminPrices.length === 0 ? (
                <p className="py-4 text-sm text-ink-muted">
                  No observations found for this filter.
                </p>
              ) : (
                <div className="space-y-3">
                  {adminPrices.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-xl border border-slate-200 bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-ink">
                              #{row.id} &middot; {row.crop.nameEn} (Grade{' '}
                              {row.grade})
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${priceStatusClass(row.status)}`}
                            >
                              {row.status}
                            </span>
                            {row.isStale && (
                              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                                Stale ({row.ageDays}d)
                              </span>
                            )}
                            {row.isSampleData && (
                              <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-600">
                                Sample Data
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-ink">
                            <strong>PKR {row.price.toLocaleString()}</strong> /{' '}
                            {row.unit.unitLabel}{' '}
                            <span className="text-xs text-ink-muted">
                              (PKR {row.normalizedPricePerKg.toFixed(2)}/kg) at{' '}
                              {row.mandi.name}, {row.mandi.city}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-ink-muted">
                            Source: {row.source} &middot; Observed:{' '}
                            {new Date(row.observedAt).toLocaleString()} &middot;
                            Entered by: {row.enteredBy.name}
                          </p>
                          {row.reviewNote && (
                            <p className="mt-1 text-xs text-ink-muted">
                              Current note: {row.reviewNote}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={reviewNotes[row.id] ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            lang === 'ur'
                              ? 'جائزہ نوٹ (فلیگ یا مسترد کرنے کے لیے ضروری)...'
                              : 'Review note (required to flag or reject)...'
                          }
                          className="min-w-56 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdminReviewPrice(row.id, 'verified')
                          }
                          className="rounded-md bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          {lang === 'ur' ? 'تصدیق کریں' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdminReviewPrice(row.id, 'flagged')
                          }
                          className="rounded-md bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                        >
                          {lang === 'ur' ? 'فلیگ کریں' : 'Flag'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdminReviewPrice(row.id, 'rejected')
                          }
                          className="rounded-md bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200"
                        >
                          {lang === 'ur' ? 'مسترد کریں' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {adminTab === 'users' && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-ink">
                    {lang === 'ur' ? 'صارفین کا انتظام' : 'User Management'}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {lang === 'ur'
                      ? 'اکاؤنٹس کی تصدیق کریں، کردار تبدیل کریں یا صارفین کو فعال/معطل کریں۔'
                      : 'Verify accounts, update roles, or suspend/activate users.'}
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void fetchUsers(userSearch);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder={
                      lang === 'ur'
                        ? 'نام، ای میل، فون تلاش کریں...'
                        : 'Search name, email, phone...'
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-agri-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-agri-800 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-agri-700"
                  >
                    {lang === 'ur' ? 'تلاش' : 'Search'}
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                {loadingUsers ? (
                  <p className="p-4 text-sm text-ink-muted">
                    {lang === 'ur' ? 'صارفین لوڈ ہو رہے ہیں...' : 'Loading users...'}
                  </p>
                ) : users.length === 0 ? (
                  <p className="p-4 text-sm text-ink-muted">
                    {lang === 'ur' ? 'کوئی صارف نہیں ملا۔' : 'No users found.'}
                  </p>
                ) : (
                  <table className="w-full border-collapse text-start text-sm">
                    <thead className="border-b border-slate-200 bg-surface/80 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <tr>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'صارف' : 'User'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'کردار' : 'Role'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'تصدیق' : 'Verification'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'حیثیت' : 'Status'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => {
                        const isSelf = user?.id === u.id;
                        return (
                          <tr key={u.id}>
                            <td className="px-3 py-3">
                              <div className="font-medium text-ink">
                                {u.name} {isSelf ? (lang === 'ur' ? '(آپ)' : '(You)') : ''}
                              </div>
                              <div className="text-xs text-ink-muted">
                                <span dir="ltr">{u.email || u.phone}</span>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <select
                                aria-label={`Role for ${u.name}`}
                                disabled={isSelf}
                                value={u.role}
                                onChange={(e) =>
                                  void handleAdminUserUpdate(u.id, {
                                    role: e.target.value as UserRole,
                                  })
                                }
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs capitalize disabled:opacity-50"
                              >
                                <option value="farmer">farmer</option>
                                <option value="buyer">buyer</option>
                                <option value="reporter">reporter</option>
                                <option value="admin">admin</option>
                              </select>
                            </td>
                            <td className="px-3 py-3">
                              <select
                                aria-label={`Verification for ${u.name}`}
                                value={u.verificationStatus}
                                onChange={(e) =>
                                  void handleAdminUserUpdate(u.id, {
                                    verificationStatus: e.target
                                      .value as VerificationStatus,
                                  })
                                }
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs capitalize"
                              >
                                <option value="unverified">unverified</option>
                                <option value="pending">pending</option>
                                <option value="verified">verified</option>
                              </select>
                            </td>
                            <td className="px-3 py-3">
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() =>
                                  void handleAdminUserUpdate(u.id, {
                                    status:
                                      u.status === 'active'
                                        ? 'suspended'
                                        : 'active',
                                  })
                                }
                                className={`rounded-md px-3 py-1 text-xs font-semibold capitalize disabled:opacity-50 ${
                                  u.status === 'active'
                                    ? 'bg-agri-100 text-agri-800 hover:bg-red-100 hover:text-red-700'
                                    : 'bg-red-100 text-red-700 hover:bg-agri-100 hover:text-agri-800'
                                }`}
                              >
                                {u.status}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {adminTab === 'crops' && (
            <div className="mt-5 space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={(e) => void handleCreateCrop(e)}
                  className="space-y-3 rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <h2 className="text-base font-semibold text-ink">
                    {lang === 'ur' ? 'نئی فصل شامل کریں' : 'Add Crop'}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={cropNameEn}
                      onChange={(e) => setCropNameEn(e.target.value)}
                      placeholder={
                        lang === 'ur'
                          ? 'انگریزی نام (مثلاً Sugarcane)'
                          : 'English name (e.g. Sugarcane)'
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={cropNameUr}
                      onChange={(e) => setCropNameUr(e.target.value)}
                      placeholder={
                        lang === 'ur' ? 'اردو نام (مثلاً گنا)' : 'Urdu name (e.g. گنا)'
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      required
                      value={cropCategory}
                      onChange={(e) => setCropCategory(e.target.value)}
                      placeholder={
                        lang === 'ur'
                          ? 'زمرہ (اناج، سبزیاں، نقد آور فصلیں)'
                          : 'Category (Grains, Vegetables, Cash Crops)'
                      }
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                    >
                      {lang === 'ur' ? 'شامل کریں' : 'Add Crop'}
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={(e) => void handleAddUnit(e)}
                  className="space-y-3 rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <h2 className="text-base font-semibold text-ink">
                    {lang === 'ur'
                      ? 'فصل کے لیے فروخت اکائی شامل کریں'
                      : 'Add Sale Unit to Crop'}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      required
                      value={unitCropId}
                      onChange={(e) =>
                        setUnitCropId(
                          e.target.value ? Number(e.target.value) : '',
                        )
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">
                        {lang === 'ur' ? 'فصل منتخب کریں...' : 'Select crop...'}
                      </option>
                      {crops.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameEn}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={unitCode}
                      onChange={(e) => setUnitCode(e.target.value)}
                      placeholder={
                        lang === 'ur'
                          ? 'اکائی کوڈ (مثلاً crate_20kg)'
                          : 'Unit code (e.g. crate_20kg)'
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={unitLabel}
                      onChange={(e) => setUnitLabel(e.target.value)}
                      placeholder={
                        lang === 'ur' ? 'لیبل (20 kg Crate)' : 'Label (20 kg Crate)'
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-1"
                    />
                    <input
                      type="number"
                      required
                      step="0.01"
                      min="0.01"
                      value={unitFactor}
                      onChange={(e) => setUnitFactor(e.target.value)}
                      placeholder={lang === 'ur' ? 'کلو وزن (20)' : 'kg factor (20)'}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                    >
                      {lang === 'ur' ? 'اکائی شامل کریں' : 'Add Unit'}
                    </button>
                  </div>
                </form>
              </div>

              {loadingCrops ? (
                <p className="text-sm text-ink-muted">
                  {lang === 'ur' ? 'فصلیں لوڈ ہو رہی ہیں...' : 'Loading crops...'}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-start text-sm">
                    <thead className="border-b border-slate-200 bg-surface/80 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <tr>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'فصل' : 'Crop'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'زمرہ' : 'Category'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'اکائیاں' : 'Units'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'حیثیت' : 'Status'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {crops.map((crop) => (
                        <tr key={crop.id}>
                          <td className="px-3 py-3">
                            <span className="font-medium text-ink">
                              {crop.nameEn}
                            </span>
                            {crop.nameUr && (
                              <span className="ms-2 text-xs text-agri-700">
                                ({crop.nameUr})
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-ink-muted">
                            {crop.category}
                          </td>
                          <td className="px-3 py-3 text-xs text-ink-muted">
                            {crop.units
                              .map(
                                (u) =>
                                  `${u.unitCode} (${Number(u.baseUnitFactor)} kg)`,
                              )
                              .join(', ')}
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleCrop(crop)}
                              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                crop.active
                                  ? 'bg-agri-100 text-agri-800'
                                  : 'bg-slate-200 text-ink-muted'
                              }`}
                            >
                              {crop.active
                                ? lang === 'ur'
                                  ? 'فعال'
                                  : 'Active'
                                : lang === 'ur'
                                  ? 'غیر فعال'
                                  : 'Inactive'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {adminTab === 'mandis' && (
            <div className="mt-5 space-y-6">
              <form
                onSubmit={(e) => void handleCreateMandi(e)}
                className="grid gap-3 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  type="text"
                  required
                  minLength={2}
                  value={mandiName}
                  onChange={(e) => setMandiName(e.target.value)}
                  placeholder={lang === 'ur' ? 'منڈی کا نام' : 'Mandi name'}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={mandiCity}
                  onChange={(e) => setMandiCity(e.target.value)}
                  placeholder={lang === 'ur' ? 'شہر' : 'City'}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={mandiDistrict}
                  onChange={(e) => setMandiDistrict(e.target.value)}
                  placeholder={lang === 'ur' ? 'ضلع' : 'District'}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={mandiAddress}
                  onChange={(e) => setMandiAddress(e.target.value)}
                  placeholder={
                    lang === 'ur' ? 'پتہ (اختیاری)' : 'Address (optional)'
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                >
                  {lang === 'ur' ? 'منڈی شامل کریں' : 'Add Mandi'}
                </button>
              </form>

              {loadingMandis ? (
                <p className="text-sm text-ink-muted">
                  {lang === 'ur' ? 'منڈیاں لوڈ ہو رہی ہیں...' : 'Loading mandis...'}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-start text-sm">
                    <thead className="border-b border-slate-200 bg-surface/80 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <tr>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'منڈی' : 'Mandi'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'شہر / ضلع' : 'City / District'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'پتہ' : 'Address'}
                        </th>
                        <th className="px-3 py-2.5 text-start">
                          {lang === 'ur' ? 'حیثیت' : 'Status'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {mandis.map((mandi) => (
                        <tr key={mandi.id}>
                          <td className="px-3 py-3 font-medium text-ink">
                            {mandi.name}
                          </td>
                          <td className="px-3 py-3 text-ink-muted">
                            {mandi.city} ({mandi.district})
                          </td>
                          <td className="px-3 py-3 text-xs text-ink-muted">
                            {mandi.address || '—'}
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleMandi(mandi)}
                              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                mandi.active
                                  ? 'bg-agri-100 text-agri-800'
                                  : 'bg-slate-200 text-ink-muted'
                              }`}
                            >
                              {mandi.active
                                ? lang === 'ur'
                                  ? 'فعال'
                                  : 'Active'
                                : lang === 'ur'
                                  ? 'غیر فعال'
                                  : 'Inactive'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
