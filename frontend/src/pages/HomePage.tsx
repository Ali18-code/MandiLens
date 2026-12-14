import {
  BarChart3,
  Calculator,
  CalendarDays,
  ClipboardCheck,
  Handshake,
  ShieldCheck,
  Sprout,
  Store,
  Wheat,
} from 'lucide-react';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type Crop,
  type MarketPriceObservation,
} from '../services/apiClient';

interface SeasonCrop {
  cropEn: string;
  cropUr: string;
  season: 'rabi' | 'kharif';
  sowingEn: string;
  sowingUr: string;
  harvestEn: string;
  harvestUr: string;
}

const PAKISTAN_CROP_CALENDAR: SeasonCrop[] = [
  {
    cropEn: 'Wheat',
    cropUr: 'گندم',
    season: 'rabi',
    sowingEn: 'Oct – Dec',
    sowingUr: 'اکتوبر – دسمبر',
    harvestEn: 'Apr – May',
    harvestUr: 'اپریل – مئی',
  },
  {
    cropEn: 'Basmati Rice',
    cropUr: 'باسمتی چاول',
    season: 'kharif',
    sowingEn: 'May – Jul',
    sowingUr: 'مئی – جولائی',
    harvestEn: 'Oct – Nov',
    harvestUr: 'اکتوبر – نومبر',
  },
  {
    cropEn: 'Cotton',
    cropUr: 'کپاس',
    season: 'kharif',
    sowingEn: 'Apr – Jun',
    sowingUr: 'اپریل – جون',
    harvestEn: 'Sep – Dec',
    harvestUr: 'ستمبر – دسمبر',
  },
  {
    cropEn: 'Sugarcane',
    cropUr: 'گنا',
    season: 'kharif',
    sowingEn: 'Feb – Mar / Sep',
    sowingUr: 'فروری – مارچ / ستمبر',
    harvestEn: 'Nov – Mar',
    harvestUr: 'نومبر – مارچ',
  },
  {
    cropEn: 'Gram (Chana Dal)',
    cropUr: 'چنا دال',
    season: 'rabi',
    sowingEn: 'Oct – Nov',
    sowingUr: 'اکتوبر – نومبر',
    harvestEn: 'Mar – Apr',
    harvestUr: 'مارچ – اپریل',
  },
  {
    cropEn: 'Potato & Onion',
    cropUr: 'آلو اور پیاز',
    season: 'rabi',
    sowingEn: 'Sep – Oct',
    sowingUr: 'ستمبر – اکتوبر',
    harvestEn: 'Jan – Mar',
    harvestUr: 'جنوری – مارچ',
  },
];

export function HomePage() {
  const { lang, t } = useI18n();
  const [tilt, setTilt] = useState({ rx: -4, ry: 8 });
  const [livePrices, setLivePrices] = useState<MarketPriceObservation[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loadingPrices, setLoadingPrices] = useState(true);
  const [counts, setCounts] = useState({ mandis: 18, crops: 13 });

  useEffect(() => {
    setLoadingPrices(true);
    void Promise.all([
      apiClient
        .getMarketPrices({ status: 'verified', latestOnly: true })
        .catch(() => []),
      apiClient.getMandis().catch(() => []),
      apiClient.getCrops().catch(() => []),
    ])
      .then(([pricesData, mandisData, cropsData]) => {
        setLivePrices(pricesData);
        setCrops(cropsData);
        setCounts({
          mandis: mandisData.length || 18,
          crops: cropsData.length || 13,
        });
      })
      .finally(() => setLoadingPrices(false));
  }, []);

  // Live 3D Stage bars computed from actual verified MySQL prices (prefers Wheat across cities)
  const stageBars = useMemo(() => {
    const wheatRows = livePrices.filter(
      (p) => p.crop.nameEn.toLowerCase() === 'wheat',
    );
    const pool = wheatRows.length >= 2 ? wheatRows : livePrices;
    const byCity = new Map<string, number>();
    for (const row of pool) {
      if (!byCity.has(row.mandi.city)) {
        byCity.set(row.mandi.city, Math.round(row.normalizedPricePerKg * 40));
      }
    }
    const entries = [...byCity.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    if (entries.length === 0) {
      return [
        { city: 'Peshawar', price: 0, pct: 94, color: 'bg-emerald-400' },
        { city: 'Lahore', price: 0, pct: 87, color: 'bg-gold-500' },
        { city: 'Multan', price: 0, pct: 81, color: 'bg-emerald-300/80' },
        { city: 'Karachi', price: 0, pct: 76, color: 'bg-sky-300/80' },
      ];
    }
    const maxVal = entries[0][1] || 1;
    const colors = [
      'bg-emerald-400',
      'bg-gold-500',
      'bg-emerald-300/85',
      'bg-sky-300/85',
    ];
    return entries.map(([city, price], idx) => ({
      city,
      price,
      pct: Math.max(40, Math.round((price / maxVal) * 100)),
      color: colors[idx % colors.length],
    }));
  }, [livePrices]);

  // Showcase up to 6 diverse verified commodity observations on the homepage
  const featuredRates = useMemo(() => {
    const picked: MarketPriceObservation[] = [];
    const seenCrops = new Set<number>();
    for (const row of livePrices) {
      if (!seenCrops.has(row.cropId)) {
        seenCrops.add(row.cropId);
        picked.push(row);
      }
      if (picked.length >= 6) break;
    }
    return picked;
  }, [livePrices]);

  const handleStageMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.round(-py * 18 * 10) / 10,
      ry: Math.round(px * 22 * 10) / 10,
    });
  };

  const resetStageTilt = () => {
    setTilt({ rx: -4, ry: 8 });
  };

  return (
    <div className="animate-fade-up space-y-10">
      {/* 1. Interactive 3D Hero Stage */}
      <section className="hero-3d relative overflow-hidden rounded-3xl border px-6 py-10 text-white sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-16 -top-16 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-10 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/20 px-3.5 py-1 text-xs font-semibold tracking-wide text-gold-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {t('heroBadge')}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
              {t('heroHeading')}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
              {t('heroDescription')}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/compare"
                className="btn-3d rounded-xl bg-gold-500 px-5 py-3 text-sm font-bold text-[#143627] transition-colors hover:bg-amber-400"
              >
                {t('ctaCompare')}
              </Link>
              <Link
                to="/market-prices"
                className="btn-3d rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20"
              >
                {t('ctaPrices')}
              </Link>
              <Link
                to="/trends"
                className="btn-3d rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20"
              >
                {t('ctaTrends')}
              </Link>
              <Link
                to="/marketplace"
                className="btn-3d rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20"
              >
                {t('ctaMarketplace')}
              </Link>
            </div>
          </div>

          {/* Interactive 3D Perspective Market Intelligence Stage (Live Data) */}
          <div
            className="scene-3d lg:col-span-5"
            dir="ltr"
            onMouseMove={handleStageMove}
            onMouseLeave={resetStageTilt}
          >
            <div
              className="stage-3d relative mx-auto max-w-sm rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                boxShadow:
                  '0 28px 50px -18px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.28)',
              }}
            >
              <div className="animate-float-3d mb-3 flex items-center justify-between rounded-xl border border-gold-500/40 bg-[#0d241a]/85 px-3.5 py-2 shadow-xl">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-100">
                    {t('stageLiveBadge')}
                  </p>
                  <p className="text-xs font-bold text-white">
                    {t('stageProvinces')}
                  </p>
                </div>
                <span className="rounded-md bg-emerald-500/25 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                  WFP Sync
                </span>
              </div>

              <div className="layer-z-2 space-y-2.5 rounded-xl border border-white/15 bg-[#0b1f17]/75 p-4 shadow-lg">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-emerald-100">
                    {t('stageVisualizer')}
                  </span>
                  <span className="text-gold-100">{t('stageMaund')}</span>
                </div>
                {stageBars.map((bar) => (
                  <div key={bar.city} className="space-y-1">
                    <div className="flex justify-between text-[10px] text-emerald-100/85">
                      <span>{bar.city}</span>
                      <span className="tabular-nums font-semibold">
                        {bar.price > 0
                          ? `PKR ${bar.price.toLocaleString()}`
                          : `${bar.pct}%`}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: `${bar.pct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="layer-z-1 mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-white/15 bg-white/10 p-2">
                  <p className="tabular-nums text-sm font-bold text-white">
                    {counts.mandis}
                  </p>
                  <p className="text-[10px] text-emerald-100/80">
                    {t('stageMandis')}
                  </p>
                </div>
                <div className="rounded-lg border border-white/15 bg-white/10 p-2">
                  <p className="tabular-nums text-sm font-bold text-gold-100">
                    {counts.crops}
                  </p>
                  <p className="text-[10px] text-emerald-100/80">
                    {t('stageCrops')}
                  </p>
                </div>
                <div className="rounded-lg border border-white/15 bg-white/10 p-2">
                  <p className="tabular-nums text-sm font-bold text-emerald-300">
                    1 Yr
                  </p>
                  <p className="text-[10px] text-emerald-100/80">
                    {t('stageRealData')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Verified All-Pakistan Mandi Rates Snapshot */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink sm:text-2xl">
              {t('homeLiveRatesTitle')}
            </h2>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              {t('homeLiveRatesSubtitle')}
            </p>
          </div>
          <Link
            to="/market-prices"
            className="text-xs font-bold text-agri-800 hover:underline sm:text-sm"
          >
            {t('homeViewAllPrices')}
          </Link>
        </div>

        {loadingPrices ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="skeleton-shimmer h-36 rounded-2xl" />
            ))}
          </div>
        ) : featuredRates.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredRates.map((item) => {
              const primaryName =
                lang === 'ur' && item.crop.nameUr
                  ? item.crop.nameUr
                  : item.crop.nameEn;
              const secondaryName =
                lang === 'ur' && item.crop.nameUr
                  ? item.crop.nameEn
                  : item.crop.nameUr;
              const perMaund = Math.round(item.normalizedPricePerKg * 40);
              return (
                <article
                  key={item.id}
                  className="card-3d flex flex-col rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        {primaryName}
                        {secondaryName && (
                          <span className="ms-1.5 text-xs font-medium text-agri-700">
                            ({secondaryName})
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-ink-muted">
                        {item.mandi.city} &middot; {t('gradeLabel')}{' '}
                        {item.grade}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-agri-100 px-2.5 py-0.5 text-[10px] font-bold text-agri-800">
                      {t('statusVerified')}
                    </span>
                  </div>

                  <div className="mt-auto pt-4">
                    <div className="flex items-baseline justify-between gap-2 border-t border-slate-100 pt-3">
                      <div>
                        <span
                          dir="ltr"
                          className="inline-block tabular-nums text-xl font-extrabold text-agri-800"
                        >
                          PKR {perMaund.toLocaleString()}
                        </span>
                        <span className="ms-1 text-[11px] text-ink-muted">
                          / 40 kg
                        </span>
                      </div>
                      <Link
                        to={`/compare?cropId=${item.cropId}`}
                        className="shrink-0 rounded-lg bg-surface px-2.5 py-1 text-[11px] font-bold text-agri-800 transition-colors hover:bg-agri-100"
                      >
                        {t('homeCompareBtn')}
                      </Link>
                    </div>

                    <p className="mt-2 truncate text-[10px] text-ink-muted">
                      <span dir="ltr">
                        {item.observedAt.slice(0, 10)} &middot; {item.source}
                      </span>
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* 3. Three Core Intelligence Pillars */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            Icon: BarChart3,
            title: t('pillar1Title'),
            desc: t('pillar1Desc'),
            accent: 'bg-agri-100 text-agri-800',
          },
          {
            Icon: Calculator,
            title: t('pillar2Title'),
            desc: t('pillar2Desc'),
            accent: 'bg-gold-100 text-gold-600',
          },
          {
            Icon: Handshake,
            title: t('pillar3Title'),
            desc: t('pillar3Desc'),
            accent: 'bg-agri-100 text-agri-800',
          },
        ].map(({ Icon, title, desc, accent }) => (
          <article
            key={title}
            className="card-3d rounded-2xl border border-slate-200 bg-white p-6"
          >
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-bold text-ink">{title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {desc}
            </p>
          </article>
        ))}
      </section>

      {/* 4. Role Workspaces Showcase */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold text-ink sm:text-2xl">
            {t('homeRolesTitle')}
          </h2>
          <p className="mt-1.5 text-xs text-ink-muted sm:text-sm">
            {t('homeRolesSubtitle')}
          </p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              Icon: Wheat,
              title: t('roleFarmer'),
              desc: t('homeRoleFarmerDesc'),
              to: '/compare',
            },
            {
              Icon: Store,
              title: t('roleBuyer'),
              desc: t('homeRoleBuyerDesc'),
              to: '/marketplace',
            },
            {
              Icon: ClipboardCheck,
              title: t('roleReporter'),
              desc: t('homeRoleReporterDesc'),
              to: '/login',
            },
            {
              Icon: ShieldCheck,
              title: t('roleAdmin'),
              desc: t('homeRoleAdminDesc'),
              to: '/login',
            },
          ].map(({ Icon, title, desc, to }) => (
            <Link
              key={title}
              to={to}
              className="group rounded-2xl border border-slate-200 bg-surface p-5 transition-all hover:border-agri-700/40"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-agri-100 text-agri-800 transition-transform duration-200 group-hover:scale-105">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-ink group-hover:text-agri-700">
                {title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                {desc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Pakistan Crop Season Calendar (Rabi & Kharif) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-ink sm:text-2xl">
              <CalendarDays className="h-5 w-5 text-agri-700" />
              <span>{t('homeSeasonTitle')}</span>
            </h2>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              {t('homeSeasonSubtitle')}
            </p>
          </div>
          <Link
            to="/trends"
            className="text-xs font-bold text-agri-800 hover:underline"
          >
            {t('ctaTrends')}
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PAKISTAN_CROP_CALENDAR.map((item) => {
            const matchedCrop = crops.find((c) =>
              item.cropEn.toLowerCase().includes(c.nameEn.toLowerCase()) ||
              c.nameEn.toLowerCase().includes(item.cropEn.split(' ')[0].toLowerCase()),
            );
            const targetUrl = matchedCrop
              ? `/trends?cropId=${matchedCrop.id}`
              : '/trends';
            return (
              <Link
                key={item.cropEn}
                to={targetUrl}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-surface p-4 text-xs transition-all hover:border-agri-700/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-ink group-hover:text-agri-700">
                    {lang === 'ur' ? item.cropUr : item.cropEn}
                    <span className="ms-1.5 text-[11px] font-medium text-agri-700">
                      ({lang === 'ur' ? item.cropEn : item.cropUr})
                    </span>
                  </h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.season === 'rabi'
                        ? 'bg-agri-100 text-agri-800'
                        : 'bg-gold-100 text-gold-600'
                    }`}
                  >
                    {item.season === 'rabi'
                      ? t('homeSeasonRabi')
                      : t('homeSeasonKharif')}
                  </span>
                </div>
                <div className="mt-2.5 flex justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Sprout className="h-3.5 w-3.5 text-agri-700" />
                    {lang === 'ur' ? item.sowingUr : item.sowingEn}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wheat className="h-3.5 w-3.5 text-gold-600" />
                    {lang === 'ur' ? item.harvestUr : item.harvestEn}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
