import { CloudSun, Printer, ShieldCheck, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { WhatsAppLogo } from '../components/BrandIcons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../app/ThemeContext';
import { useToast } from '../components/ToastContext';
import { useAuth } from '../features/auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type CityWeatherAdvisory,
  type CompareMarketsResponse,
  type Crop,
  type EstimateCostsResponse,
  type Mandi,
} from '../services/apiClient';

type EngineTab = 'compare' | 'calculator';

interface SavedComparisonSnapshot {
  id: string;
  savedAt: string;
  cropName: string;
  quantity: number;
  unitCode: string;
  originDistrict: string;
  topMandi: string;
  topNetProceeds: number;
  inputs: {
    cropId: number;
    quantity: string;
    unitCode: string;
    maundKgOverride: string;
    originDistrict: string;
    grade: string;
    selectedMandiIds: number[];
    commissionPercent: string;
    transportRatePerKm: string;
    loadingUnloadingCost: string;
    packagingCost: string;
    additionalCosts: string;
    maxAgeDays: string;
    includeUnverified: boolean;
  };
}

const SAVED_COMPARISONS_KEY = 'mandilens_saved_comparisons';

const PAKISTAN_ORIGINS = [
  'Faisalabad',
  'Lahore',
  'Multan',
  'Karachi',
  'Peshawar',
  'Quetta',
  'Rawalpindi',
  'Islamabad',
  'Gujranwala',
  'Sargodha',
  'Bahawalpur',
  'Sahiwal',
  'Hyderabad',
  'Sukkur',
  'Mardan',
];

function loadSavedSnapshots(): SavedComparisonSnapshot[] {
  try {
    const raw = localStorage.getItem(SAVED_COMPARISONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedComparisonSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CompareMarketsPage() {
  const { user } = useAuth();
  const { isNight } = useTheme();
  const { showToast } = useToast();
  const { lang, t } = useI18n();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<EngineTab>('compare');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);

  // Compare Markets form inputs
  const [cropId, setCropId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState('100');
  const [unitCode, setUnitCode] = useState('maund');
  const [maundKgOverride, setMaundKgOverride] = useState('40');
  const [originDistrict, setOriginDistrict] = useState(
    user?.farmerProfile?.district || 'Faisalabad',
  );
  const [grade, setGrade] = useState('');
  const [selectedMandiIds, setSelectedMandiIds] = useState<number[]>([]);

  // Editable selling cost assumptions
  const [commissionPercent, setCommissionPercent] = useState('2');
  const [transportRatePerKm, setTransportRatePerKm] = useState('45');
  const [loadingUnloadingCost, setLoadingUnloadingCost] = useState('2500');
  const [packagingCost, setPackagingCost] = useState('1500');
  const [additionalCosts, setAdditionalCosts] = useState('500');
  const [maxAgeDays, setMaxAgeDays] = useState('');
  const [includeUnverified, setIncludeUnverified] = useState(false);

  // Per-mandi custom transport overrides
  const [customTransport, setCustomTransport] = useState<
    Record<number, string>
  >({});

  // Saved comparisons (synced to MySQL when logged in, localStorage fallback for guests)
  const [savedSnapshots, setSavedSnapshots] =
    useState<SavedComparisonSnapshot[]>(loadSavedSnapshots);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void apiClient
      .getSavedItems('comparison')
      .then((rows) => {
        if (rows.length > 0) {
          setSavedSnapshots(
            rows.map((r) => ({
              ...(r.payload as unknown as SavedComparisonSnapshot),
              id: `db-${r.id}`,
            })),
          );
        }
      })
      .catch(() => {
        // fallback to localStorage
      });
  }, [user]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompareMarketsResponse | null>(null);

  // Live weather & transport advisory (Origin + Top Target Mandi)
  const [originWeather, setOriginWeather] =
    useState<CityWeatherAdvisory | null>(null);
  const [targetWeather, setTargetWeather] =
    useState<CityWeatherAdvisory | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);

  // Single-market manual profit calculator state
  const [calcQty, setCalcQty] = useState('100');
  const [calcPrice, setCalcPrice] = useState('2900');
  const [calcTransport, setCalcTransport] = useState('4500');
  const [calcDistance, setCalcDistance] = useState('');
  const [calcRatePerKm, setCalcRatePerKm] = useState('45');
  const [calcComm, setCalcComm] = useState('2');
  const [calcLoading, setCalcLoading] = useState('1500');
  const [calcPackaging, setCalcPackaging] = useState('1000');
  const [calcOther, setCalcOther] = useState('0');
  const [calcResult, setCalcResult] = useState<EstimateCostsResponse | null>(
    null,
  );
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calcBusy, setCalcBusy] = useState(false);

  useEffect(() => {
    void Promise.all([apiClient.getCrops(), apiClient.getMandis()])
      .then(([cropsData, mandisData]) => {
        setCrops(cropsData);
        setMandis(mandisData);
        const paramCropId = Number(searchParams.get('cropId'));
        const paramOrigin = searchParams.get('origin');
        if (paramOrigin) setOriginDistrict(paramOrigin);
        const initialCrop =
          cropsData.find((c) => c.id === paramCropId) ??
          cropsData.find((c) => c.nameEn === 'Wheat') ??
          cropsData[0];
        if (initialCrop) {
          setCropId(initialCrop.id);
          const hasMaund = initialCrop.units.some((u) => u.unitCode === 'maund');
          setUnitCode(
            hasMaund ? 'maund' : (initialCrop.units[0]?.unitCode ?? 'kg'),
          );
        }
      })
      .catch(() => {
        setError('Unable to load crop and mandi lists.');
      });
  }, []);

  const selectedCrop = useMemo(
    () => crops.find((c) => c.id === Number(cropId)),
    [crops, cropId],
  );

  const toggleMandiSelection = (id: number) => {
    setSelectedMandiIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const runComparison = async (overridesMap = customTransport) => {
    if (!cropId || !originDistrict.trim()) return;
    setSubmitting(true);
    setError(null);
    setSaveNotice(null);

    const mandiCostOverrides = Object.entries(overridesMap)
      .filter(([, val]) => val.trim() !== '' && Number.isFinite(Number(val)))
      .map(([id, val]) => ({
        mandiId: Number(id),
        transportCost: Math.max(0, Number(val)),
      }));

    try {
      const response = await apiClient.compareMarkets({
        cropId: Number(cropId),
        quantity: Number(quantity),
        unitCode,
        origin: { district: originDistrict.trim() },
        grade: grade.trim() || undefined,
        mandiIds:
          selectedMandiIds.length > 0 ? selectedMandiIds : undefined,
        commissionPercent: Number(commissionPercent) || 0,
        transportRatePerKm: Number(transportRatePerKm) || 0,
        loadingUnloadingCost: Number(loadingUnloadingCost) || 0,
        packagingCost: Number(packagingCost) || 0,
        additionalCosts: Number(additionalCosts) || 0,
        maundKgOverride:
          unitCode === 'maund' && Number(maundKgOverride) > 0
            ? Number(maundKgOverride)
            : undefined,
        maxAgeDays: maxAgeDays.trim() ? Number(maxAgeDays) : undefined,
        includeUnverified,
        mandiCostOverrides:
          mandiCostOverrides.length > 0 ? mandiCostOverrides : undefined,
      });
      setResult(response);

      // Load live weather advisory for Origin and Top Ranked Mandi
      setLoadingWeather(true);
      const topCity = response.results[0]?.city;
      void Promise.all([
        apiClient.getWeatherAdvisory(originDistrict.trim()).catch(() => null),
        topCity && topCity.toLowerCase() !== originDistrict.trim().toLowerCase()
          ? apiClient.getWeatherAdvisory(topCity).catch(() => null)
          : Promise.resolve(null),
      ])
        .then(([origW, targW]) => {
          setOriginWeather(origW);
          setTargetWeather(targW);
        })
        .finally(() => setLoadingWeather(false));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to calculate comparison.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runComparison();
  };

  const handleSaveSnapshot = async () => {
    if (!result || !cropId || result.results.length === 0) return;
    const top = result.results[0];
    const snapshot: SavedComparisonSnapshot = {
      id: String(Date.now()),
      savedAt: new Date().toISOString(),
      cropName: result.crop.nameEn,
      quantity: result.quantity,
      unitCode: result.unit.unitCode,
      originDistrict: result.origin.district,
      topMandi: `${top.mandiName} (${top.city})`,
      topNetProceeds: top.netProceeds,
      inputs: {
        cropId: Number(cropId),
        quantity,
        unitCode,
        maundKgOverride,
        originDistrict,
        grade,
        selectedMandiIds,
        commissionPercent,
        transportRatePerKm,
        loadingUnloadingCost,
        packagingCost,
        additionalCosts,
        maxAgeDays,
        includeUnverified,
      },
    };

    if (user) {
      try {
        const created = await apiClient.createSavedItem({
          kind: 'comparison',
          label: `${snapshot.quantity} ${snapshot.unitCode} ${snapshot.cropName} (${snapshot.originDistrict})`,
          payload: snapshot as unknown as Record<string, unknown>,
        });
        snapshot.id = `db-${created.id}`;
      } catch {
        // fall through to local save
      }
    }

    const next = [snapshot, ...savedSnapshots].slice(0, 6);
    setSavedSnapshots(next);
    localStorage.setItem(SAVED_COMPARISONS_KEY, JSON.stringify(next));
    setSaveNotice(
      user
        ? lang === 'ur'
          ? 'موازنہ آپ کے اکاؤنٹ میں محفوظ ہو گیا (تمام ڈیوائسز پر دستیاب)۔'
          : 'Comparison saved to your account (synced across devices).'
        : 'Comparison & cost assumptions saved to this browser.',
    );
    showToast(t('btnSaveComparison'), 'success');
  };

  const handleLoadSnapshot = (snap: SavedComparisonSnapshot) => {
    const i = snap.inputs;
    setCropId(i.cropId);
    setQuantity(i.quantity);
    setUnitCode(i.unitCode);
    setMaundKgOverride(i.maundKgOverride);
    setOriginDistrict(i.originDistrict);
    setGrade(i.grade);
    setSelectedMandiIds(i.selectedMandiIds);
    setCommissionPercent(i.commissionPercent);
    setTransportRatePerKm(i.transportRatePerKm);
    setLoadingUnloadingCost(i.loadingUnloadingCost);
    setPackagingCost(i.packagingCost);
    setAdditionalCosts(i.additionalCosts);
    setMaxAgeDays(i.maxAgeDays);
    setIncludeUnverified(i.includeUnverified);
    setCustomTransport({});
    setSaveNotice(`Loaded saved assumptions from ${new Date(snap.savedAt).toLocaleString()}. Click Compare to run.`);
  };

  const handleManualCalculate = async (e: FormEvent) => {
    e.preventDefault();
    setCalcBusy(true);
    setCalcError(null);
    try {
      const res = await apiClient.estimateCosts({
        quantity: Number(calcQty),
        pricePerUnit: Number(calcPrice),
        transportCost: calcTransport.trim()
          ? Number(calcTransport)
          : undefined,
        distanceKm:
          !calcTransport.trim() && calcDistance.trim()
            ? Number(calcDistance)
            : undefined,
        transportRatePerKm: Number(calcRatePerKm) || 45,
        commissionPercent: Number(calcComm) || 0,
        loadingUnloadingCost: Number(calcLoading) || 0,
        packagingCost: Number(calcPackaging) || 0,
        additionalCosts: Number(calcOther) || 0,
      });
      setCalcResult(res);
    } catch (err) {
      setCalcError(
        err instanceof Error ? err.message : 'Unable to estimate costs.',
      );
    } finally {
      setCalcBusy(false);
    }
  };

  const buildComparisonWhatsAppUrl = () => {
    if (!result || result.results.length === 0) return '#';
    const top = result.results[0];
    const cropLabel =
      lang === 'ur' && result.crop.nameUr
        ? result.crop.nameUr
        : result.crop.nameEn;
    const lines =
      lang === 'ur'
        ? [
            `*منڈی لینز — خالص آمدنی کا موازنہ*`,
            `فصل: ${cropLabel} (${result.quantity} ${result.unit.unitLabel})`,
            `روانگی: ${result.origin.district}`,
            ``,
            `*بہترین منڈی (#1):* ${top.mandiName} (${top.city})`,
            `• ریٹ: PKR ${top.pricePerUnit.toLocaleString()} / ${result.unit.unitCode}`,
            `• کل فروخت: PKR ${top.grossValue.toLocaleString()}`,
            `• کل اخراجات: -PKR ${top.totalSellingCosts.toLocaleString()}`,
            `• *متوقع خالص آمدنی: PKR ${top.netProceeds.toLocaleString()}*`,
            ...(result.results.slice(1, 3).map(
              (r) =>
                `#${r.rank} ${r.city}: PKR ${r.netProceeds.toLocaleString()} خالص`,
            )),
            ``,
            `نوٹ: یہ تخمینہ ہے — فروخت سے پہلے مقامی ریٹ اور کرایہ کی تصدیق کریں۔`,
          ]
        : [
            `*MandiLens — Net Proceeds Comparison*`,
            `Crop: ${cropLabel} (${result.quantity} ${result.unit.unitLabel})`,
            `Origin: ${result.origin.district}`,
            ``,
            `*Top Ranked Mandi (#1):* ${top.mandiName} (${top.city})`,
            `• Rate: PKR ${top.pricePerUnit.toLocaleString()} / ${result.unit.unitCode}`,
            `• Gross Sale: PKR ${top.grossValue.toLocaleString()}`,
            `• Selling Costs: -PKR ${top.totalSellingCosts.toLocaleString()}`,
            `• *Est. Net Proceeds: PKR ${top.netProceeds.toLocaleString()}*`,
            ...(result.results.slice(1, 3).map(
              (r) =>
                `#${r.rank} ${r.city}: PKR ${r.netProceeds.toLocaleString()} net`,
            )),
            ``,
            `Note: Estimates only — verify live local mandi rate & transport before dispatch.`,
          ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const buildSingleCalcWhatsAppUrl = () => {
    if (!calcResult) return '#';
    const lines =
      lang === 'ur'
        ? [
            `*منڈی لینز — منافع کیلکولیٹر*`,
            `مقدار: ${calcQty} × PKR ${Number(calcPrice).toLocaleString()}`,
            `کل فروخت: PKR ${calcResult.grossValue.toLocaleString()}`,
            `کل اخراجات: -PKR ${calcResult.totalSellingCosts.toLocaleString()}`,
            `*متوقع خالص آمدنی: PKR ${calcResult.estimatedNetProceeds.toLocaleString()}*`,
          ]
        : [
            `*MandiLens — Profit Calculator Summary*`,
            `Quantity: ${calcQty} × PKR ${Number(calcPrice).toLocaleString()}`,
            `Gross Value: PKR ${calcResult.grossValue.toLocaleString()}`,
            `Total Selling Costs: -PKR ${calcResult.totalSellingCosts.toLocaleString()}`,
            `*Estimated Net Proceeds: PKR ${calcResult.estimatedNetProceeds.toLocaleString()}*`,
          ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const renderWeatherCard = (w: CityWeatherAdvisory, tag: string) => {
    const badgeClass =
      w.advisory.level === 'rain_alert'
        ? 'bg-red-100 text-red-700'
        : w.advisory.level === 'caution'
          ? 'bg-amber-100 text-amber-800'
          : 'bg-agri-100 text-agri-800';
    return (
      <div
        key={`${tag}-${w.city}`}
        className="rounded-xl border border-slate-200 bg-surface p-4 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-ink">
              {tag}
            </span>
            <h3 className="text-sm font-bold text-ink">{w.city}</h3>
          </div>
          {w.current && (
            <span dir="ltr" className="font-bold text-agri-800">
              {w.current.tempC}°C &middot;{' '}
              {lang === 'ur' ? w.current.conditionUr : w.current.conditionEn}
            </span>
          )}
        </div>

        <p
          className={`mt-2 inline-block rounded-md px-2.5 py-1 text-[11px] font-semibold ${badgeClass}`}
        >
          {lang === 'ur' ? w.advisory.titleUr : w.advisory.titleEn}
        </p>
        <p className="mt-1.5 text-ink-muted">
          {lang === 'ur' ? w.advisory.detailUr : w.advisory.detailEn}
        </p>

        {w.current && (
          <p className="mt-2 text-[11px] text-ink-muted">
            {t('weatherHumidity')}:{' '}
            <strong dir="ltr" className="inline-block text-ink">
              {w.current.humidityPct}%
            </strong>{' '}
            &middot; {t('weatherWind')}:{' '}
            <strong dir="ltr" className="inline-block text-ink">
              {w.current.windKmh} km/h
            </strong>
          </p>
        )}

        {w.forecast.length > 0 && (
          <div className="mt-2.5 grid grid-cols-3 gap-1.5" dir="ltr">
            {w.forecast.slice(0, 3).map((d) => (
              <div
                key={d.date}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-[10px]"
              >
                <p className="font-semibold text-ink">{d.date.slice(5)}</p>
                <p className="text-ink-muted">
                  {d.tempMinC}°–{d.tempMaxC}°C
                </p>
                <p
                  className={
                    d.rainProbabilityPct >= 50
                      ? 'font-bold text-red-700'
                      : 'text-agri-700'
                  }
                >
                  {t('weatherRainChance')} {d.rainProbabilityPct}%
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const barChartData = useMemo(
    () =>
      (result?.results ?? []).map((r) => ({
        name: `${r.city} (#${r.rank})`,
        netProceeds: r.netProceeds,
        sellingCosts: r.totalSellingCosts,
      })),
    [result],
  );

  return (
    <div className="space-y-6">
      <section className="hero-3d rounded-2xl border px-6 py-7 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border border-gold-500/40 bg-gold-500/20 px-3 py-1 text-xs font-semibold text-gold-100">
              {t('compareBadge')}
            </span>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              {t('compareTitle')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-emerald-100/90">
              {t('compareSubtitle')}
            </p>
          </div>
          <div className="flex rounded-lg border border-white/15 bg-black/25 p-1">
            <button
              type="button"
              onClick={() => setTab('compare')}
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                tab === 'compare'
                  ? 'bg-gold-500 text-[#143627] shadow-xs'
                  : 'text-emerald-100 hover:text-white'
              }`}
            >
              {t('tabCompareMandis')}
            </button>
            <button
              type="button"
              onClick={() => setTab('calculator')}
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                tab === 'calculator'
                  ? 'bg-gold-500 text-[#143627] shadow-xs'
                  : 'text-emerald-100 hover:text-white'
              }`}
            >
              {t('tabProfitCalculator')}
            </button>
          </div>
        </div>
      </section>

      {tab === 'calculator' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleManualCalculate(e)}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
          >
            <div>
              <h2 className="text-lg font-bold text-ink">
                {t('singleCalcTitle')}
              </h2>
              <p className="text-xs text-ink-muted">
                {t('singleCalcSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-2 items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-ink">
                  {t('labelQuantity')}
                </label>
                <input
                  type="number"
                  required
                  min="0.1"
                  step="any"
                  value={calcQty}
                  onChange={(e) => setCalcQty(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">
                  {t('labelPricePerUnit')}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={calcPrice}
                  onChange={(e) => setCalcPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 items-end gap-2">
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelTransportPkr')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={calcTransport}
                  onChange={(e) => setCalcTransport(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelDistanceKm')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={calcDistance}
                  onChange={(e) => setCalcDistance(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelRatePerKm')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={calcRatePerKm}
                  onChange={(e) => setCalcRatePerKm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelCommission')}
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.1"
                  value={calcComm}
                  onChange={(e) => setCalcComm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelLoading')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={calcLoading}
                  onChange={(e) => setCalcLoading(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelPackaging')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={calcPackaging}
                  onChange={(e) => setCalcPackaging(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  {t('labelOther')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={calcOther}
                  onChange={(e) => setCalcOther(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={calcBusy}
              className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
            >
              {calcBusy ? t('btnCalculating') : t('btnCalculateSingle')}
            </button>
          </form>

          <div className="lg:col-span-7">
            {calcError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {calcError}
              </div>
            )}
            {!calcResult ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-ink-muted">
                {t('singleCalcEmpty')}
              </div>
            ) : (
              <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-ink-muted">
                      {t('estNetProceeds')}
                    </p>
                    <p dir="ltr" className="text-3xl font-bold text-agri-800">
                      PKR {calcResult.estimatedNetProceeds.toLocaleString()}
                    </p>
                  </div>
                  <div className="text-start text-xs text-ink-muted sm:text-end">
                    <p>
                      {t('grossSaleValue')}:{' '}
                      <strong dir="ltr" className="inline-block text-ink">
                        PKR {calcResult.grossValue.toLocaleString()}
                      </strong>
                    </p>
                    <p>
                      {t('totalSellingCosts')}:{' '}
                      <strong dir="ltr" className="inline-block text-red-700">
                        &minus; PKR {calcResult.totalSellingCosts.toLocaleString()}
                      </strong>
                    </p>
                  </div>
                </div>

                {!calcResult.transportCostKnown && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {t('hiwRule3')}
                  </p>
                )}

                <dl className="divide-y divide-slate-100 text-sm">
                  <div className="flex justify-between py-2">
                    <dt className="text-ink-muted">
                      {t('labelTransport')} ({calcResult.transportCostSource})
                    </dt>
                    <dd dir="ltr" className="font-medium text-ink">
                      {calcResult.transportCostKnown
                        ? `PKR ${(calcResult.transportCost ?? 0).toLocaleString()}`
                        : t('labelUnknown')}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-ink-muted">
                      {t('labelCommission')} ({calcResult.commissionPercent}%)
                    </dt>
                    <dd dir="ltr" className="font-medium text-ink">
                      PKR {calcResult.commissionCost.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-ink-muted">{t('labelLoading')}</dt>
                    <dd dir="ltr" className="font-medium text-ink">
                      PKR {calcResult.loadingUnloadingCost.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-ink-muted">{t('labelPackaging')}</dt>
                    <dd dir="ltr" className="font-medium text-ink">
                      PKR {calcResult.packagingCost.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-ink-muted">{t('labelOther')}</dt>
                    <dd dir="ltr" className="font-medium text-ink">
                      PKR {calcResult.otherCosts.toLocaleString()}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 no-print">
                  <a
                    href={buildSingleCalcWhatsAppUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-agri-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-agri-700"
                  >
                    <WhatsAppLogo className="h-3.5 w-3.5" />
                    <span>{t('shareWhatsApp')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>{t('printPdfSheet')}</span>
                  </button>
                </div>

                <p className="text-xs text-ink-muted">
                  {calcResult.disclaimer}
                </p>
              </section>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h2 className="text-base font-bold text-ink">
                {t('stepCropOrigin')}
              </h2>

              <div>
                <label
                  htmlFor="cmp-crop"
                  className="block text-xs font-medium text-ink"
                >
                  {t('labelCrop')}
                </label>
                <select
                  id="cmp-crop"
                  required
                  value={cropId}
                  onChange={(e) => {
                    const nextId = Number(e.target.value);
                    setCropId(nextId);
                    setCustomTransport({});
                    const c = crops.find((x) => x.id === nextId);
                    if (c && !c.units.some((u) => u.unitCode === unitCode)) {
                      setUnitCode(c.units[0]?.unitCode ?? 'kg');
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ur' && c.nameUr
                        ? `${c.nameUr} (${c.nameEn})`
                        : `${c.nameEn}${c.nameUr ? ` (${c.nameUr})` : ''}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label
                    htmlFor="cmp-qty"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelQuantity')}
                  </label>
                  <input
                    id="cmp-qty"
                    type="number"
                    required
                    min="0.1"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cmp-unit"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelSaleUnit')}
                  </label>
                  <select
                    id="cmp-unit"
                    value={unitCode}
                    onChange={(e) => setUnitCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {selectedCrop?.units.map((u) => (
                      <option key={u.id} value={u.unitCode}>
                        {u.unitLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {unitCode === 'maund' && (
                <div>
                  <label
                    htmlFor="cmp-maund-kg"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelMaundConvention')}
                  </label>
                  <input
                    id="cmp-maund-kg"
                    type="number"
                    min="1"
                    step="0.5"
                    value={maundKgOverride}
                    onChange={(e) => setMaundKgOverride(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {t('maundHint')}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label
                    htmlFor="cmp-origin"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelOrigin')}
                  </label>
                  <input
                    id="cmp-origin"
                    list="pakistan-cities"
                    required
                    value={originDistrict}
                    onChange={(e) => setOriginDistrict(e.target.value)}
                    placeholder="Faisalabad"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <datalist id="pakistan-cities">
                    {Array.from(
                      new Set([
                        ...PAKISTAN_ORIGINS,
                        ...mandis.map((m) => m.city),
                      ]),
                    ).map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label
                    htmlFor="cmp-grade"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelGradeOptional')}
                  </label>
                  <input
                    id="cmp-grade"
                    type="text"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder={t('gradePlaceholder')}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <details className="rounded-lg border border-slate-200 bg-surface p-3">
                <summary className="cursor-pointer text-xs font-semibold text-ink">
                  {t('shortlistTitle')} (
                  {selectedMandiIds.length === 0
                    ? t('shortlistAll')
                    : `${selectedMandiIds.length} ${t('shortlistSelected')}`}
                  )
                </summary>
                <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pe-1 text-xs">
                  {selectedMandiIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedMandiIds([])}
                      className="text-[11px] font-semibold text-agri-700 hover:underline"
                    >
                      {t('clearSelection')}
                    </button>
                  )}
                  {mandis.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-2 text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMandiIds.includes(m.id)}
                        onChange={() => toggleMandiSelection(m.id)}
                        className="h-3.5 w-3.5 rounded border-slate-300"
                      />
                      <span>
                        {m.name} ({m.city})
                      </span>
                    </label>
                  ))}
                </div>
              </details>

              <div className="border-t border-slate-200 pt-4">
                <h2 className="text-base font-bold text-ink">
                  {t('stepSellingCosts')}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {t('stepSellingCostsHint')}
                </p>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label
                    htmlFor="cmp-comm"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelCommission')}
                  </label>
                  <input
                    id="cmp-comm"
                    type="number"
                    min="0"
                    max="50"
                    step="0.1"
                    value={commissionPercent}
                    onChange={(e) => setCommissionPercent(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cmp-trate"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelTransportRate')}
                  </label>
                  <input
                    id="cmp-trate"
                    type="number"
                    min="0"
                    step="1"
                    value={transportRatePerKm}
                    onChange={(e) => setTransportRatePerKm(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 items-end gap-2">
                <div>
                  <label
                    htmlFor="cmp-load"
                    className="block text-[11px] font-medium text-ink"
                  >
                    {t('labelLoading')}
                  </label>
                  <input
                    id="cmp-load"
                    type="number"
                    min="0"
                    value={loadingUnloadingCost}
                    onChange={(e) => setLoadingUnloadingCost(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cmp-pack"
                    className="block text-[11px] font-medium text-ink"
                  >
                    {t('labelPackaging')}
                  </label>
                  <input
                    id="cmp-pack"
                    type="number"
                    min="0"
                    value={packagingCost}
                    onChange={(e) => setPackagingCost(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cmp-other"
                    className="block text-[11px] font-medium text-ink"
                  >
                    {t('labelOther')}
                  </label>
                  <input
                    id="cmp-other"
                    type="number"
                    min="0"
                    value={additionalCosts}
                    onChange={(e) => setAdditionalCosts(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label
                    htmlFor="cmp-age"
                    className="block text-xs font-medium text-ink"
                  >
                    {t('labelMaxAge')}
                  </label>
                  <input
                    id="cmp-age"
                    type="number"
                    min="1"
                    max="365"
                    value={maxAgeDays}
                    onChange={(e) => setMaxAgeDays(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 pb-2 text-xs text-ink-muted">
                  <input
                    type="checkbox"
                    checked={includeUnverified}
                    onChange={(e) => setIncludeUnverified(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  {t('labelIncludeUnverified')}
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
              >
                {submitting ? t('btnCalculating') : t('btnCompare')}
              </button>
            </form>

            {savedSnapshots.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                  {t('savedComparisonsTitle')} ({savedSnapshots.length})
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {savedSnapshots.map((snap) => (
                    <li
                      key={snap.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-surface p-2.5"
                    >
                      <div>
                        <p className="font-semibold text-ink">
                          {snap.quantity} {snap.unitCode} {snap.cropName} (
                          {snap.originDistrict})
                        </p>
                        <p dir="ltr" className="text-[11px] text-ink-muted">
                          #1 {snap.topMandi} &middot; PKR{' '}
                          {snap.topNetProceeds.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLoadSnapshot(snap)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-slate-50"
                      >
                        {t('btnLoad')}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div className="space-y-5 lg:col-span-8">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {saveNotice && (
              <div className="rounded-xl border border-agri-700/30 bg-agri-100 px-4 py-2.5 text-xs text-agri-900">
                {saveNotice}
              </div>
            )}

            {!result && !error && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-base font-semibold text-ink">
                  {t('compareReadyTitle')}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {t('compareReadyDesc')}
                </p>
              </div>
            )}

            {result && (
              <>
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-ink">
                        {lang === 'ur' && result.crop.nameUr
                          ? result.crop.nameUr
                          : result.crop.nameEn}
                        {lang === 'ur' && result.crop.nameUr ? (
                          <span className="ms-2 text-sm font-medium text-agri-700">
                            ({result.crop.nameEn})
                          </span>
                        ) : result.crop.nameUr ? (
                          <span className="ms-2 text-sm font-medium text-agri-700">
                            ({result.crop.nameUr})
                          </span>
                        ) : null}{' '}
                        &mdash;{' '}
                        <span dir="ltr" className="inline-block">
                          {result.quantity} {result.unit.unitLabel} (
                          {result.totalWeightKg.toLocaleString()} kg)
                        </span>
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {t('labelOrigin')}:{' '}
                        <strong>{result.origin.district}</strong> &middot;{' '}
                        {result.statusMessage}
                      </p>
                    </div>
                    {result.results.length > 0 && (
                      <div className="flex flex-wrap gap-2 no-print">
                        <a
                          href={buildComparisonWhatsAppUrl()}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          <WhatsAppLogo className="h-3.5 w-3.5" />
                          <span>{t('shareWhatsApp')}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>{t('printPdfSheet')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveSnapshot()}
                          className="rounded-lg border border-agri-800 px-3 py-1.5 text-xs font-semibold text-agri-800 hover:bg-agri-100"
                        >
                          {t('btnSaveComparison')}
                        </button>
                      </div>
                    )}
                  </div>

                  {result.warnings.length > 0 && (
                    <ul className="mt-3 space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                      {result.warnings.map((w) => (
                        <li key={w}>&bull; {w}</li>
                      ))}
                    </ul>
                  )}

                  {result.results.length === 0 ? (
                    <div className="mt-4 rounded-lg border border-slate-200 bg-surface p-5 text-sm text-ink-muted">
                      {result.statusMessage}
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        {t('chartCompareTitle')}
                      </p>
                      <div className="h-64 w-full" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={barChartData}
                            layout="vertical"
                            margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke={isNight ? '#263a31' : '#e2e8f0'}
                            />
                            <XAxis
                              type="number"
                              tick={{
                                fontSize: 11,
                                fill: isNight ? '#a9b9b1' : '#4b5b67',
                              }}
                            />
                            <YAxis
                              type="category"
                              dataKey="name"
                              width={110}
                              tick={{
                                fontSize: 11,
                                fill: isNight ? '#e6ece8' : '#1f2933',
                              }}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: isNight
                                  ? '#15211c'
                                  : '#fcfcfa',
                                borderColor: isNight ? '#2d453b' : '#cbd5e1',
                                color: isNight ? '#e6ece8' : '#1f2933',
                                borderRadius: '0.5rem',
                              }}
                              formatter={(val) =>
                                `PKR ${Number(val).toLocaleString()}`
                              }
                            />
                            <Legend
                              wrapperStyle={{
                                fontSize: 12,
                                color: isNight ? '#e6ece8' : '#1f2933',
                              }}
                            />
                            <Bar
                              dataKey="netProceeds"
                              name="Estimated Net Proceeds"
                              fill={isNight ? '#52b788' : '#1b4332'}
                              radius={[0, 4, 4, 0]}
                            />
                            <Bar
                              dataKey="sellingCosts"
                              name="Total Selling Costs"
                              fill={isNight ? '#e5c158' : '#c59b27'}
                              radius={[0, 4, 4, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </section>

                {(loadingWeather || originWeather || targetWeather) && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                        <CloudSun className="h-4 w-4 text-agri-700" />
                        <span>{t('weatherTitle')}</span>
                      </h3>
                      <span className="text-[11px] text-ink-muted">
                        Open-Meteo
                      </span>
                    </div>
                    {loadingWeather ? (
                      <p className="mt-2 text-xs text-ink-muted">
                        {t('weatherLoading')}
                      </p>
                    ) : (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {originWeather &&
                          renderWeatherCard(originWeather, t('weatherOriginTag'))}
                        {targetWeather &&
                          renderWeatherCard(targetWeather, t('weatherTargetTag'))}
                      </div>
                    )}
                  </section>
                )}

                {result.results.length >= 2 && (() => {
                  const bestNet = result.results[0];
                  const highestHeadline = [...result.results].sort(
                    (a, b) => b.pricePerUnit - a.pricePerUnit,
                  )[0];
                  const runnerUp = result.results[1];
                  const beatsHigherHeadline =
                    highestHeadline.mandiId !== bestNet.mandiId;
                  const netAdvantageVsHeadline = Math.round(
                    bestNet.netProceeds - highestHeadline.netProceeds,
                  );
                  const netAdvantageVsSecond = Math.round(
                    bestNet.netProceeds - runnerUp.netProceeds,
                  );
                  return (
                    <section className="rounded-2xl border border-agri-700/30 bg-agri-100/60 p-5 shadow-xs">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-agri-800">
                            <TrendingUp className="h-4 w-4" />
                            <span>
                              {beatsHigherHeadline
                                ? lang === 'ur'
                                  ? 'زیادہ ریٹ بمقابلہ بہترین خالص منافع'
                                  : 'Highest Headline Price vs. Best Net Profit'
                                : lang === 'ur'
                                  ? 'بہترین فروخت کا فیصلہ'
                                  : 'Recommended Selling Decision'}
                            </span>
                          </p>
                          <p className="text-sm font-semibold text-ink">
                            {beatsHigherHeadline ? (
                              lang === 'ur' ? (
                                <>
                                  <strong>{highestHeadline.mandiName}</strong> کا ریٹ سب سے زیادہ ہے (PKR {highestHeadline.pricePerUnit.toLocaleString()}/{result.unit.unitCode})، لیکن اخراجات کے بعد <strong>{bestNet.mandiName}</strong> آپ کو تقریباً{' '}
                                  <strong className="text-agri-800">PKR {netAdvantageVsHeadline.toLocaleString()}</strong> زیادہ خالص آمدنی دے گی۔
                                </>
                              ) : (
                                <>
                                  <strong>{highestHeadline.mandiName}</strong> quotes the highest headline rate (PKR {highestHeadline.pricePerUnit.toLocaleString()}/{result.unit.unitCode}), yet after transport &amp; selling expenses <strong>{bestNet.mandiName}</strong> earns an estimated{' '}
                                  <strong className="text-agri-800">PKR {netAdvantageVsHeadline.toLocaleString()} more net</strong>.
                                </>
                              )
                            ) : lang === 'ur' ? (
                              <>
                                <strong>{bestNet.mandiName}</strong> ({bestNet.city}) اس وقت سب سے زیادہ متوقع خالص آمدنی دے رہی ہے — دوسرے نمبر ({runnerUp.city}) کے مقابلے میں{' '}
                                <strong className="text-agri-800">+PKR {netAdvantageVsSecond.toLocaleString()}</strong> بہتر۔
                              </>
                            ) : (
                              <>
                                <strong>{bestNet.mandiName}</strong> ({bestNet.city}) delivers the highest estimated net proceeds —{' '}
                                <strong className="text-agri-800">+PKR {netAdvantageVsSecond.toLocaleString()}</strong> ahead of #2 ({runnerUp.city}).
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </section>
                  );
                })()}

                {result.results.map((item) => {
                  const confidenceLevel =
                    item.verificationStatus === 'verified' &&
                    !item.isStale &&
                    item.transportCostKnown
                      ? 'high'
                      : item.verificationStatus === 'verified' &&
                          item.transportCostKnown
                        ? 'medium'
                        : 'low';
                  const confidenceBadge =
                    confidenceLevel === 'high'
                      ? {
                          cls: 'bg-agri-100 text-agri-800',
                          label: lang === 'ur' ? 'اعلیٰ اعتماد' : 'High Confidence',
                        }
                      : confidenceLevel === 'medium'
                        ? {
                            cls: 'bg-amber-100 text-amber-800',
                            label: lang === 'ur' ? 'درمیانہ اعتماد' : 'Medium Confidence',
                          }
                        : {
                            cls: 'bg-red-100 text-red-700',
                            label: lang === 'ur' ? 'کم اعتماد' : 'Low Confidence',
                          };
                  return (
                  <article
                    key={item.mandiId}
                    className={`rounded-2xl border bg-white p-5 shadow-xs ${
                      item.rank === 1
                        ? 'border-agri-800 ring-1 ring-agri-800/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              item.rank === 1
                                ? 'bg-agri-800 text-white'
                                : 'bg-slate-100 text-ink'
                            }`}
                          >
                            {t('rankLabel')} #{item.rank}
                          </span>
                          <h3 className="text-lg font-bold text-ink">
                            {item.mandiName}
                          </h3>
                          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-gold-600">
                            {t('suitabilityLabel')}: {item.suitability.score}/100
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${confidenceBadge.cls}`}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            <span>{confidenceBadge.label}</span>
                          </span>
                          <span className="text-xs text-ink-muted">
                            {item.city} &middot; {t('gradeLabel')}: {item.grade}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-agri-800">
                          {item.explanation}
                        </p>
                      </div>

                      <div className="text-start sm:text-end">
                        <p className="text-xs uppercase tracking-wide text-ink-muted">
                          {t('estNetProceeds')}
                        </p>
                        <p className="text-2xl font-bold tabular-nums text-agri-800">
                          <span dir="ltr">
                            PKR {item.netProceeds.toLocaleString()}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 rounded-xl bg-surface p-4 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-ink-muted">{t('normalizedLabel')}</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-ink">
                          <span dir="ltr">
                            PKR {item.pricePerUnit.toLocaleString()} /{' '}
                            {result.unit.unitCode}
                          </span>
                        </p>
                        <p className="text-[11px] tabular-nums text-ink-muted">
                          <span dir="ltr">
                            PKR {item.normalizedPricePerKg.toFixed(2)} / kg
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-ink-muted">{t('grossSaleValue')}</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-ink">
                          <span dir="ltr">
                            PKR {item.grossValue.toLocaleString()}
                          </span>
                        </p>
                        <p className="text-[11px] tabular-nums text-ink-muted">
                          <span dir="ltr">
                            {result.quantity} &times; PKR{' '}
                            {item.pricePerUnit.toLocaleString()}
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-ink-muted">
                          {t('totalSellingCosts')}
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums text-red-700">
                          <span dir="ltr">
                            &minus; PKR {item.totalSellingCosts.toLocaleString()}
                          </span>
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {item.transportCostKnown
                            ? item.transportCostSource
                            : t('labelUnknown')}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-muted sm:grid-cols-5">
                      <div className="flex flex-col justify-between rounded-md border border-slate-100 p-2">
                        <span className="block text-[11px]">
                          {t('labelTransport')}
                        </span>
                        <strong className="mt-1 block tabular-nums text-ink">
                          <span dir="ltr">
                            {item.transportCostKnown
                              ? `PKR ${(item.transportCost ?? 0).toLocaleString()}`
                              : t('labelUnknown')}
                          </span>
                        </strong>
                      </div>
                      <div className="flex flex-col justify-between rounded-md border border-slate-100 p-2">
                        <span className="block text-[11px]">
                          {t('labelCommission')} ({item.commissionPercent}%)
                        </span>
                        <strong className="mt-1 block tabular-nums text-ink">
                          <span dir="ltr">
                            PKR {item.commissionCost.toLocaleString()}
                          </span>
                        </strong>
                      </div>
                      <div className="flex flex-col justify-between rounded-md border border-slate-100 p-2">
                        <span className="block text-[11px]">
                          {t('labelLoading')}
                        </span>
                        <strong className="mt-1 block tabular-nums text-ink">
                          <span dir="ltr">
                            PKR {item.loadingUnloadingCost.toLocaleString()}
                          </span>
                        </strong>
                      </div>
                      <div className="flex flex-col justify-between rounded-md border border-slate-100 p-2">
                        <span className="block text-[11px]">
                          {t('labelPackaging')}
                        </span>
                        <strong className="mt-1 block tabular-nums text-ink">
                          <span dir="ltr">
                            PKR {item.packagingCost.toLocaleString()}
                          </span>
                        </strong>
                      </div>
                      <div className="flex flex-col justify-between rounded-md border border-slate-100 p-2">
                        <span className="block text-[11px]">
                          {t('labelOther')}
                        </span>
                        <strong className="mt-1 block tabular-nums text-ink">
                          <span dir="ltr">
                            PKR {item.otherCosts.toLocaleString()}
                          </span>
                        </strong>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <label className="text-xs text-ink-muted">
                        {t('customTransportFor')} {item.city} (PKR):
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={customTransport[item.mandiId] ?? ''}
                        onChange={(e) =>
                          setCustomTransport((prev) => ({
                            ...prev,
                            [item.mandiId]: e.target.value,
                          }))
                        }
                        placeholder={
                          item.transportCost !== null
                            ? String(item.transportCost)
                            : 'PKR'
                        }
                        className="w-32 rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void runComparison(customTransport)}
                        className="rounded-md border border-agri-800 px-2.5 py-1 text-xs font-semibold text-agri-800 hover:bg-agri-100"
                      >
                        {t('btnRecalculate')}
                      </button>
                    </div>

                    <div className="mt-3 space-y-1 text-[11px] text-ink-muted">
                      <p>{item.unitConversionNote}</p>
                      <p>
                        <strong>{t('sourceLabel')}:</strong> {item.source}{' '}
                        &middot; <strong>{t('observedLabel')}:</strong>{' '}
                        <span dir="ltr" className="inline-block">
                          {new Date(item.priceObservedAt).toLocaleDateString()}{' '}
                          ({item.ageDays}d)
                        </span>
                      </p>
                      <p>{item.suitability.note}</p>
                      {item.warnings.map((w) => (
                        <p key={w} className="text-amber-800">
                          {w}
                        </p>
                      ))}
                    </div>
                  </article>
                  );
                })}

                <p className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-ink-muted">
                  <strong>{t('importantDisclaimer')}</strong>{' '}
                  {result.assumptions.disclaimer}
                </p>

                {result.excludedMandis.length > 0 && (
                  <details className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-ink-muted">
                    <summary className="cursor-pointer font-semibold text-ink">
                      {t('excludedMarketsTitle')} ({result.excludedMandis.length})
                    </summary>
                    <ul className="mt-2 space-y-1">
                      {result.excludedMandis.map((ex) => (
                        <li key={ex.mandiId}>
                          <strong>
                            {ex.mandiName} ({ex.city}):
                          </strong>{' '}
                          {ex.reason}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
