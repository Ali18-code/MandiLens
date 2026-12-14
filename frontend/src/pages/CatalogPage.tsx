import { Map as MapIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PakistanMandiMap } from '../components/PakistanMandiMap';
import { VoiceMicButton } from '../components/VoiceMicButton';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type Crop,
  type Mandi,
  type MarketPriceObservation,
} from '../services/apiClient';

type DirectoryTab = 'crops' | 'mandis';
type MandiViewMode = 'list' | 'map';

function detectRegion(address: string | null): string {
  const addr = (address ?? '').toLowerCase();
  if (addr.includes('punjab')) return 'Punjab';
  if (addr.includes('sindh')) return 'Sindh';
  if (addr.includes('khyber pakhtunkhwa') || addr.includes('kpk'))
    return 'Khyber Pakhtunkhwa';
  if (addr.includes('balochistan')) return 'Balochistan';
  if (addr.includes('islamabad')) return 'Islamabad';
  if (addr.includes('gilgit')) return 'Gilgit-Baltistan';
  if (addr.includes('kashmir') || addr.includes('ajk'))
    return 'Azad Jammu & Kashmir';
  return 'Other';
}

export function CatalogPage() {
  const { lang, t } = useI18n();
  const [searchParams] = useSearchParams();
  const initialMandiId = Number(searchParams.get('mandiId')) || null;

  const [tab, setTab] = useState<DirectoryTab>(
    initialMandiId ? 'mandis' : 'crops',
  );
  const [mandiView, setMandiView] = useState<MandiViewMode>(
    initialMandiId ? 'map' : 'list',
  );
  const [selectedMandiId, setSelectedMandiId] = useState<number | null>(
    initialMandiId,
  );
  const [mapCropId, setMapCropId] = useState<number | ''>('');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [latestPrices, setLatestPrices] = useState<MarketPriceObservation[]>(
    [],
  );
  const [cropSearch, setCropSearch] = useState('');
  const [cropCategory, setCropCategory] = useState('');
  const [mandiSearch, setMandiSearch] = useState('');
  const [mandiRegion, setMandiRegion] = useState('');
  const [mandiDistrict, setMandiDistrict] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cropsData, mandisData, pricesData] = await Promise.all([
        apiClient.getCrops(),
        apiClient.getMandis(),
        apiClient
          .getMarketPrices({ status: 'verified', latestOnly: true })
          .catch(() => []),
      ]);
      setCrops(cropsData);
      setMandis(mandisData);
      setLatestPrices(pricesData);
      const wheat = cropsData.find((c) => c.nameEn === 'Wheat') ?? cropsData[0];
      if (wheat) setMapCropId(wheat.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load directory data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    const mParam = Number(searchParams.get('mandiId'));
    if (mParam) {
      setTab('mandis');
      setMandiView('map');
      setSelectedMandiId(mParam);
    }
  }, [searchParams]);

  const categories = useMemo(
    () => Array.from(new Set(crops.map((c) => c.category))).sort(),
    [crops],
  );

  const regions = useMemo(
    () =>
      Array.from(new Set(mandis.map((m) => detectRegion(m.address)))).sort(),
    [mandis],
  );

  const districts = useMemo(
    () =>
      Array.from(
        new Set(
          mandis
            .filter((m) => !mandiRegion || detectRegion(m.address) === mandiRegion)
            .map((m) => m.district),
        ),
      ).sort(),
    [mandis, mandiRegion],
  );

  const filteredCrops = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    return crops.filter((crop) => {
      if (cropCategory && crop.category !== cropCategory) return false;
      if (!q) return true;
      return (
        crop.nameEn.toLowerCase().includes(q) ||
        (crop.nameUr?.toLowerCase().includes(q) ?? false) ||
        crop.category.toLowerCase().includes(q)
      );
    });
  }, [crops, cropSearch, cropCategory]);

  const filteredMandis = useMemo(() => {
    const q = mandiSearch.trim().toLowerCase();
    return mandis.filter((mandi) => {
      if (mandiRegion && detectRegion(mandi.address) !== mandiRegion)
        return false;
      if (mandiDistrict && mandi.district !== mandiDistrict) return false;
      if (!q) return true;
      return (
        mandi.name.toLowerCase().includes(q) ||
        mandi.city.toLowerCase().includes(q) ||
        mandi.district.toLowerCase().includes(q) ||
        (mandi.address?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [mandis, mandiSearch, mandiRegion, mandiDistrict]);

  const priceByMandiId = useMemo(() => {
    const map: Record<number, { perMaund: number; date: string }> = {};
    for (const p of latestPrices) {
      if (mapCropId && p.cropId !== Number(mapCropId)) continue;
      if (!map[p.mandiId]) {
        map[p.mandiId] = {
          perMaund: Math.round(p.normalizedPricePerKg * 40),
          date: p.observedAt.slice(0, 10),
        };
      }
    }
    return map;
  }, [latestPrices, mapCropId]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">{t('dirTitle')}</h1>
            <p className="mt-1 text-sm text-ink-muted">{t('dirSubtitle')}</p>
          </div>
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('crops')}
              className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                tab === 'crops'
                  ? 'bg-white text-agri-800 shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t('dirCropsTab')} ({crops.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('mandis')}
              className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                tab === 'mandis'
                  ? 'bg-white text-agri-800 shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t('dirMandisTab')} ({mandis.length})
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-agri-700/20 bg-agri-100/70 px-4 py-2.5 text-xs text-ink">
          <strong>{t('dirCoverageLabel')}</strong> {t('dirCoverageNotice')}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton-shimmer h-40 rounded-xl" />
          ))}
        </div>
      ) : tab === 'crops' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="flex flex-1 items-center gap-1.5 sm:max-w-xs">
              <input
                type="search"
                value={cropSearch}
                onChange={(e) => setCropSearch(e.target.value)}
                placeholder={t('searchCropsPlaceholder')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
              <VoiceMicButton onTranscript={(text) => setCropSearch(text)} />
            </div>
            <select
              aria-label={t('allCategories')}
              value={cropCategory}
              onChange={(e) => setCropCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
            >
              <option value="">{t('allCategories')}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {filteredCrops.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
              {t('noCropsMatch')}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCrops.map((crop) => {
                const primaryName =
                  lang === 'ur' && crop.nameUr ? crop.nameUr : crop.nameEn;
                const secondaryName =
                  lang === 'ur' && crop.nameUr ? crop.nameEn : crop.nameUr;
                return (
                  <article
                    key={crop.id}
                    className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-ink">
                          {primaryName}
                        </h2>
                        {secondaryName && (
                          <p className="mt-0.5 text-sm font-medium text-agri-700">
                            {secondaryName}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-agri-100 px-2.5 py-0.5 text-xs font-semibold text-agri-800">
                        {crop.category}
                      </span>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                        {t('supportedUnits')}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-ink">
                        {crop.units.map((u) => (
                          <li
                            key={u.id}
                            className="flex items-center justify-between gap-2 rounded-md bg-surface px-2.5 py-1.5"
                          >
                            <span className="font-medium">{u.unitLabel}</span>
                            <span dir="ltr" className="shrink-0 tabular-nums text-ink-muted">
                              {Number(u.baseUnitFactor)} kg
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-semibold">
                        <Link
                          to={`/market-prices?cropId=${crop.id}`}
                          className="text-agri-800 hover:underline"
                        >
                          {t('viewMarketPricesBtn')}
                        </Link>
                        <Link
                          to={`/compare?cropId=${crop.id}`}
                          className="text-gold-600 hover:underline"
                        >
                          {t('homeCompareBtn')} {lang === 'ur' ? '←' : '→'}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 sm:w-72">
                <input
                  type="search"
                  value={mandiSearch}
                  onChange={(e) => setMandiSearch(e.target.value)}
                  placeholder={t('searchMandisPlaceholder')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
                <VoiceMicButton onTranscript={(text) => setMandiSearch(text)} />
              </div>
              <select
                aria-label={lang === 'ur' ? 'تمام صوبے' : 'All Provinces / Regions'}
                value={mandiRegion}
                onChange={(e) => {
                  setMandiRegion(e.target.value);
                  setMandiDistrict('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              >
                <option value="">
                  {lang === 'ur' ? 'تمام صوبے اور خطے' : 'All Provinces / Regions'}
                </option>
                {regions.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
              <select
                aria-label={t('allDistricts')}
                value={mandiDistrict}
                onChange={(e) => setMandiDistrict(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              >
                <option value="">{t('allDistricts')}</option>
                {districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMandiView('list')}
                className={`rounded-md px-3 py-1.5 ${
                  mandiView === 'list'
                    ? 'bg-white text-agri-800 shadow-xs'
                    : 'text-ink-muted'
                }`}
              >
                {t('dirListView')}
              </button>
              <button
                type="button"
                onClick={() => setMandiView('map')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                  mandiView === 'map'
                    ? 'bg-white text-agri-800 shadow-xs'
                    : 'text-ink-muted'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>{t('dirMapView')}</span>
              </button>
            </div>
          </div>

          {filteredMandis.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
              {t('noMandisMatch')}
            </div>
          ) : mandiView === 'map' ? (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">
                      {lang === 'ur' ? 'نقشے پر قیمت دکھائیں:' : 'Live Price Pins:'}
                    </span>
                    <select
                      aria-label={t('labelCrop')}
                      value={mapCropId}
                      onChange={(e) =>
                        setMapCropId(e.target.value ? Number(e.target.value) : '')
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      {crops.map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'ur' && c.nameUr ? c.nameUr : c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      {lang === 'ur' ? 'زیادہ ریٹ' : 'Top Rate'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                      {lang === 'ur' ? 'درمیانہ' : 'Mid'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                      {lang === 'ur' ? 'رجسٹرڈ' : 'Active'}
                    </span>
                  </div>
                </div>

                <PakistanMandiMap
                  mandis={filteredMandis}
                  priceByMandiId={priceByMandiId}
                  selectedMandiId={selectedMandiId}
                  onSelectMandi={setSelectedMandiId}
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
                {(() => {
                  const active =
                    filteredMandis.find((m) => m.id === selectedMandiId) ??
                    filteredMandis[0];
                  const activeRate = priceByMandiId[active.id];
                  return (
                    <div className="space-y-3">
                      <span className="inline-block rounded-full bg-agri-100 px-2.5 py-0.5 text-xs font-semibold text-agri-800">
                        {t('selectedMarketBadge')}
                      </span>
                      <h2 className="text-lg font-bold text-ink">
                        {active.name}
                      </h2>
                      <p className="text-sm font-medium text-agri-700">
                        {active.city} &middot; {t('districtLabel')}{' '}
                        {active.district}
                      </p>
                      {activeRate && (
                        <div className="rounded-xl bg-surface p-3 text-xs">
                          <p className="text-ink-muted">
                            {t('statusVerified')} ({activeRate.date})
                          </p>
                          <p
                            dir="ltr"
                            className="tabular-nums mt-0.5 text-lg font-extrabold text-agri-800"
                          >
                            PKR {activeRate.perMaund.toLocaleString()} / 40 kg
                          </p>
                        </div>
                      )}
                      {active.address && (
                        <p className="text-xs text-ink-muted">
                          {active.address}
                        </p>
                      )}
                      {active.latitude && active.longitude && (
                        <p className="text-xs text-ink-muted">
                          {t('coordinatesLabel')}{' '}
                          <span dir="ltr" className="inline-block">
                            {Number(active.latitude).toFixed(4)},{' '}
                            {Number(active.longitude).toFixed(4)}
                          </span>
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Link
                          to={`/market-prices?mandiId=${active.id}`}
                          className="rounded-lg bg-agri-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          {t('viewMarketPricesBtn')}
                        </Link>
                        <Link
                          to={`/compare?origin=${encodeURIComponent(active.city)}${mapCropId ? `&cropId=${mapCropId}` : ''}`}
                          className="rounded-lg border border-agri-800 px-3.5 py-2 text-xs font-semibold text-agri-800 hover:bg-agri-100"
                        >
                          {t('homeCompareBtn')}
                        </Link>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMandis.map((mandi) => {
                const liveRate = priceByMandiId[mandi.id];
                return (
                  <article
                    key={mandi.id}
                    className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-semibold text-ink">
                        {mandi.name}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          liveRate
                            ? 'bg-agri-100 text-agri-800'
                            : 'bg-slate-100 text-ink-muted'
                        }`}
                      >
                        {liveRate
                          ? lang === 'ur'
                            ? 'لائیو ریٹس'
                            : 'Live Rates'
                          : lang === 'ur'
                            ? 'ڈائریکٹری'
                            : 'Directory'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-agri-700">
                      {mandi.city} &middot; {t('districtLabel')} {mandi.district}
                    </p>
                    {mandi.address && (
                      <p className="mt-1 text-xs text-ink-muted">
                        {mandi.address}
                      </p>
                    )}
                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs font-semibold">
                        <Link
                          to={`/market-prices?mandiId=${mandi.id}`}
                          className="text-agri-800 hover:underline"
                        >
                          {t('viewMarketPricesBtn')}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMandiId(mandi.id);
                            setMandiView('map');
                          }}
                          className="inline-flex items-center gap-1 text-gold-600 hover:underline"
                        >
                          <MapIcon className="h-3.5 w-3.5" />
                          <span>{t('dirMapView')}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
