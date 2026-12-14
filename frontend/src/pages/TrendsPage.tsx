import { Activity, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../app/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type Crop,
  type MarketPriceObservation,
  type SupplyDemandItem,
} from '../services/apiClient';

type TrendSection = 'day' | 'week' | 'range';
type RangePreset = '30d' | '90d' | '180d' | '1y' | 'custom';

const DAY_LINE_COLORS = [
  '#1b4332',
  '#b5891b',
  '#0284c7',
  '#b45309',
  '#7c3aed',
  '#dc2626',
];

const NIGHT_LINE_COLORS = [
  '#6ee7b7',
  '#f0cb63',
  '#60a5fa',
  '#fb923c',
  '#c4b5fd',
  '#f87171',
];

function getWeekStart(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const diff = (day + 6) % 7; // Monday as week start
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function TrendsPage() {
  const { isNight } = useTheme();
  const { lang, t } = useI18n();
  const [searchParams] = useSearchParams();
  const lineColors = isNight ? NIGHT_LINE_COLORS : DAY_LINE_COLORS;

  const [crops, setCrops] = useState<Crop[]>([]);
  const [cropId, setCropId] = useState<number | ''>('');
  const [displayUnit, setDisplayUnit] = useState<'kg' | 'maund'>('maund');
  const [section, setSection] = useState<TrendSection>('day');

  // Particular Day state
  const [selectedDay, setSelectedDay] = useState('');

  // Particular Week state (Monday start of 7-day window)
  const [selectedWeekStart, setSelectedWeekStart] = useState('');

  // Multi-month / Custom Range state
  const [rangePreset, setRangePreset] = useState<RangePreset>('90d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const [rows, setRows] = useState<MarketPriceObservation[]>([]);
  const [supplyDemand, setSupplyDemand] = useState<SupplyDemandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void apiClient.getSupplyDemand().then(setSupplyDemand).catch(() => {});
  }, []);

  useEffect(() => {
    void apiClient
      .getCrops()
      .then((data) => {
        setCrops(data);
        const paramCropId = Number(searchParams.get('cropId'));
        const initial =
          data.find((c) => c.id === paramCropId) ??
          data.find((c) => c.nameEn === 'Wheat') ??
          data[0];
        if (initial) setCropId(initial.id);
      })
      .catch(() => setError('Unable to load crops list.'));
  }, []);

  useEffect(() => {
    if (!cropId) return;
    setLoading(true);
    setError(null);
    void apiClient
      .getMarketPriceHistory({
        cropId: Number(cropId),
        includeUnverified: false,
      })
      .then((data) => {
        setRows(data);
        if (data.length > 0) {
          const latestDate = data[data.length - 1].observedAt.slice(0, 10);
          const earliestDate = data[0].observedAt.slice(0, 10);
          setSelectedDay(latestDate);
          setSelectedWeekStart(getWeekStart(latestDate));
          setCustomFrom(earliestDate);
          setCustomTo(latestDate);
        } else {
          setSelectedDay('');
          setSelectedWeekStart('');
        }
      })
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load historical price trends.',
        ),
      )
      .finally(() => setLoading(false));
  }, [cropId]);

  const multiplier = displayUnit === 'maund' ? 40 : 1;
  const unitHeading =
    displayUnit === 'maund' ? 'PKR / Maund (40 kg)' : 'PKR / Kilogram (kg)';

  const availableDates = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.observedAt.slice(0, 10)))).sort(
        (a, b) => b.localeCompare(a),
      ),
    [rows],
  );

  const availableWeeks = useMemo(
    () =>
      Array.from(
        new Set(availableDates.map((d) => getWeekStart(d))),
      ).sort((a, b) => b.localeCompare(a)),
    [availableDates],
  );

  // 1) Particular Day filtered rows
  const dayRows = useMemo(() => {
    if (!selectedDay) return [];
    return rows.filter((r) => r.observedAt.slice(0, 10) === selectedDay);
  }, [rows, selectedDay]);

  const dayBarData = useMemo(
    () =>
      dayRows.map((r) => ({
        city: r.mandi.city,
        mandi: r.mandi.name,
        price: Math.round(r.normalizedPricePerKg * multiplier * 100) / 100,
      })),
    [dayRows, multiplier],
  );

  // 2) Particular Week (7-day window) filtered rows
  const weekEnd = selectedWeekStart ? addDays(selectedWeekStart, 6) : '';
  const weekRows = useMemo(() => {
    if (!selectedWeekStart) return [];
    return rows.filter((r) => {
      const d = r.observedAt.slice(0, 10);
      return d >= selectedWeekStart && d <= weekEnd;
    });
  }, [rows, selectedWeekStart, weekEnd]);

  const weekCitySummary = useMemo(() => {
    const map = new Map<
      string,
      { city: string; values: number[]; latestDate: string }
    >();
    for (const r of weekRows) {
      const val = Math.round(r.normalizedPricePerKg * multiplier * 100) / 100;
      const d = r.observedAt.slice(0, 10);
      const cur = map.get(r.mandi.city) ?? {
        city: r.mandi.city,
        values: [],
        latestDate: d,
      };
      cur.values.push(val);
      if (d > cur.latestDate) cur.latestDate = d;
      map.set(r.mandi.city, cur);
    }
    return [...map.values()].map((item) => ({
      city: item.city,
      avgPrice:
        Math.round(
          (item.values.reduce((a, b) => a + b, 0) / item.values.length) * 100,
        ) / 100,
      minPrice: Math.min(...item.values),
      maxPrice: Math.max(...item.values),
      observations: item.values.length,
      latestDate: item.latestDate,
    }));
  }, [weekRows, multiplier]);

  // 3) Range filtered rows (30d / 90d / 180d / 1y / custom)
  const rangeRows = useMemo(() => {
    if (rows.length === 0) return [];
    const latestDate = rows[rows.length - 1].observedAt.slice(0, 10);

    if (rangePreset === 'custom') {
      return rows.filter((r) => {
        const d = r.observedAt.slice(0, 10);
        if (customFrom && d < customFrom) return false;
        if (customTo && d > customTo) return false;
        return true;
      });
    }

    const daysBack =
      rangePreset === '30d'
        ? 31
        : rangePreset === '90d'
          ? 92
          : rangePreset === '180d'
            ? 183
            : 366;
    const cutoff = addDays(latestDate, -daysBack);
    return rows.filter((r) => r.observedAt.slice(0, 10) >= cutoff);
  }, [rows, rangePreset, customFrom, customTo]);

  const { rangeChartData, rangeCities } = useMemo(() => {
    const citySet = new Set<string>();
    const byDate = new Map<string, Record<string, string | number>>();

    for (const r of rangeRows) {
      const dateKey = r.observedAt.slice(0, 10);
      const city = r.mandi.city;
      citySet.add(city);
      const entry = byDate.get(dateKey) ?? { date: dateKey };
      entry[city] = Math.round(r.normalizedPricePerKg * multiplier * 100) / 100;
      byDate.set(dateKey, entry);
    }

    const sortedDates = [...byDate.keys()].sort();
    return {
      rangeChartData: sortedDates.map((d) => byDate.get(d)!),
      rangeCities: [...citySet].sort(),
    };
  }, [rangeRows, multiplier]);

  const activeRows =
    section === 'day' ? dayRows : section === 'week' ? weekRows : rangeRows;

  const summaryStats = useMemo(() => {
    if (activeRows.length === 0) return null;
    const vals = activeRows.map(
      (r) => Math.round(r.normalizedPricePerKg * multiplier * 100) / 100,
    );
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg =
      Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
    return { min, avg, max, count: vals.length };
  }, [activeRows, multiplier]);

  // Period-over-Period % Change per city (compares latest date in activeRows vs previous recorded date for each city)
  const cityChangeStats = useMemo(() => {
    const sourceRows = section === 'range' ? rangeRows : rows;
    const byCity = new Map<
      string,
      Array<{ date: string; price: number }>
    >();
    for (const r of sourceRows) {
      const city = r.mandi.city;
      const list = byCity.get(city) ?? [];
      list.push({
        date: r.observedAt.slice(0, 10),
        price: Math.round(r.normalizedPricePerKg * multiplier * 100) / 100,
      });
      byCity.set(city, list);
    }

    const stats: Array<{
      city: string;
      latestDate: string;
      latestPrice: number;
      prevDate: string;
      prevPrice: number;
      deltaPct: number;
    }> = [];

    for (const [city, entries] of byCity.entries()) {
      const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
      // For Day/Week view, compare selected date/week's latest against the immediately preceding observation;
      // for Range view, compare earliest in range vs latest in range.
      let targetIdx = sorted.length - 1;
      if (section === 'day' && selectedDay) {
        const idx = sorted.findIndex((e) => e.date === selectedDay);
        if (idx > 0) targetIdx = idx;
      } else if (section === 'week' && weekEnd) {
        const idx = [...sorted]
          .reverse()
          .findIndex((e) => e.date <= weekEnd);
        if (idx >= 0) targetIdx = sorted.length - 1 - idx;
      }

      const prevIdx = section === 'range' ? 0 : targetIdx - 1;
      if (prevIdx >= 0 && targetIdx > prevIdx && sorted[prevIdx].price > 0) {
        const latest = sorted[targetIdx];
        const prev = sorted[prevIdx];
        const deltaPct =
          Math.round(((latest.price - prev.price) / prev.price) * 1000) / 10;
        stats.push({
          city,
          latestDate: latest.date,
          latestPrice: latest.price,
          prevDate: prev.date,
          prevPrice: prev.price,
          deltaPct,
        });
      }
    }

    return stats.sort((a, b) => b.deltaPct - a.deltaPct);
  }, [section, rangeRows, rows, multiplier, selectedDay, weekEnd]);

  // Transparent 30-day statistical trend projection with uncertainty band (non-guaranteed estimate)
  const trendProjection = useMemo(() => {
    if (rows.length < 3) return null;
    const byDate = new Map<string, number[]>();
    for (const r of rows) {
      const d = r.observedAt.slice(0, 10);
      const arr = byDate.get(d) ?? [];
      arr.push(r.normalizedPricePerKg * multiplier);
      byDate.set(d, arr);
    }
    const pts = [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, vals]) => ({
        t: new Date(`${date}T00:00:00Z`).getTime() / 86_400_000,
        y: vals.reduce((s, v) => s + v, 0) / vals.length,
        date,
      }));
    if (pts.length < 3) return null;

    const n = pts.length;
    const t0 = pts[0].t;
    const xs = pts.map((p) => p.t - t0);
    const ys = pts.map((p) => p.y);
    const meanX = xs.reduce((a, b) => a + b, 0) / n;
    const meanY = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (xs[i] - meanX) * (ys[i] - meanY);
      den += (xs[i] - meanX) ** 2;
    }
    const slopePerDay = den > 0 ? num / den : 0;
    const intercept = meanY - slopePerDay * meanX;
    const residuals = xs.map((x, i) => ys[i] - (intercept + slopePerDay * x));
    const stdErr = Math.sqrt(
      residuals.reduce((s, r) => s + r * r, 0) / Math.max(1, n - 2),
    );
    const lastX = xs[n - 1];
    const latestAvg = Math.round(ys[n - 1]);
    const projected30d = Math.max(
      1,
      Math.round(intercept + slopePerDay * (lastX + 30)),
    );
    const band = Math.max(Math.round(latestAvg * 0.03), Math.round(stdErr * 1.28));
    const low = Math.max(1, projected30d - band);
    const high = projected30d + band;
    const changePct =
      latestAvg > 0
        ? Math.round(((projected30d - latestAvg) / latestAvg) * 1000) / 10
        : 0;
    return {
      latestAvg,
      projected30d,
      low,
      high,
      changePct,
      pointsUsed: n,
      latestDate: pts[n - 1].date,
    };
  }, [rows, multiplier]);

  const selectedCrop = crops.find((c) => c.id === Number(cropId));
  const selectedCropLabel =
    lang === 'ur' && selectedCrop?.nameUr
      ? selectedCrop.nameUr
      : selectedCrop?.nameEn;

  const tooltipStyle = {
    backgroundColor: isNight ? '#15211c' : '#fcfcfa',
    borderColor: isNight ? '#2d453b' : '#cbd5e1',
    color: isNight ? '#e6ece8' : '#1f2933',
    borderRadius: '0.5rem',
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">{t('trendsTitle')}</h1>
            <p className="mt-1 text-sm text-ink-muted">{t('trendsSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label={t('labelCrop')}
              value={cropId}
              onChange={(e) => setCropId(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'ur' && c.nameUr
                    ? `${c.nameUr} (${c.nameEn})`
                    : `${c.nameEn}${c.nameUr ? ` (${c.nameUr})` : ''}`}
                </option>
              ))}
            </select>

            <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDisplayUnit('maund')}
                className={`rounded-md px-3 py-1.5 ${
                  displayUnit === 'maund'
                    ? 'bg-white text-agri-800 shadow-xs'
                    : 'text-ink-muted'
                }`}
              >
                {t('unitMaundBtn')}
              </button>
              <button
                type="button"
                onClick={() => setDisplayUnit('kg')}
                className={`rounded-md px-3 py-1.5 ${
                  displayUnit === 'kg'
                    ? 'bg-white text-agri-800 shadow-xs'
                    : 'text-ink-muted'
                }`}
              >
                {t('unitKgBtn')}
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Period Sections: Particular Day | Particular Week | Multi-Month & Custom Range */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
          {(
            [
              { id: 'day', label: t('trendDayTab') },
              { id: 'week', label: t('trendWeekTab') },
              { id: 'range', label: t('trendRangeTab') },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                section === item.id
                  ? 'bg-agri-800 text-white'
                  : 'bg-slate-100 text-ink-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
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
        <div className="space-y-4">
          <div className="skeleton-shimmer h-80 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton-shimmer h-20 rounded-xl" />
            ))}
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
          {t('noTrendsYet')} <strong>{selectedCropLabel}</strong>.
        </div>
      ) : (
        <>
          {/* SECTION 1: PARTICULAR DAY */}
          {section === 'day' && (
            <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    {t('daySnapshotTitle')} &mdash; {selectedCropLabel}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t('daySnapshotDesc')} ({unitHeading}).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="trend-day-picker"
                    className="text-xs font-medium text-ink"
                  >
                    {t('selectDate')}
                  </label>
                  <input
                    id="trend-day-picker"
                    type="date"
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              {availableDates.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-ink-muted">{t('recordedDates')}</span>
                  {availableDates.slice(0, 8).map((d) => (
                    <button
                      key={d}
                      type="button"
                      dir="ltr"
                      onClick={() => setSelectedDay(d)}
                      className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                        selectedDay === d
                          ? 'bg-agri-800 text-white'
                          : 'bg-slate-100 text-ink-muted hover:text-ink'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}

              {dayBarData.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-surface p-5 text-sm text-ink-muted">
                  {t('noDayObs')}{' '}
                  <strong dir="ltr" className="inline-block">
                    {selectedDay}
                  </strong>
                  .
                </div>
              ) : (
                <div className="h-72 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dayBarData}
                      margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={isNight ? '#263a31' : '#e2e8f0'}
                      />
                      <XAxis
                        dataKey="city"
                        tick={{
                          fontSize: 12,
                          fill: isNight ? '#e6ece8' : '#1f2933',
                        }}
                      />
                      <YAxis
                        tick={{
                          fontSize: 11,
                          fill: isNight ? '#a9b9b1' : '#4b5b67',
                        }}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val) =>
                          `PKR ${Number(val).toLocaleString()} (${displayUnit})`
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="price"
                        name={`${selectedDay} (${unitHeading})`}
                        fill={isNight ? '#52b788' : '#1b4332'}
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: PARTICULAR WEEK (7-DAY WINDOW) */}
          {section === 'week' && (
            <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    {t('weekViewTitle')} &mdash; {selectedCropLabel}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t('weekWindowLabel')}{' '}
                    <strong dir="ltr" className="inline-block">
                      {selectedWeekStart} — {weekEnd}
                    </strong>{' '}
                    ({unitHeading}).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="trend-week-picker"
                    className="text-xs font-medium text-ink"
                  >
                    {t('weekStarting')}
                  </label>
                  <input
                    id="trend-week-picker"
                    type="date"
                    value={selectedWeekStart}
                    onChange={(e) =>
                      setSelectedWeekStart(
                        e.target.value ? getWeekStart(e.target.value) : '',
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              {availableWeeks.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-ink-muted">{t('weeksWithData')}</span>
                  {availableWeeks.slice(0, 8).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedWeekStart(w)}
                      className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                        selectedWeekStart === w
                          ? 'bg-agri-800 text-white'
                          : 'bg-slate-100 text-ink-muted hover:text-ink'
                      }`}
                    >
                      {t('weekOf')}{' '}
                      <span dir="ltr" className="inline-block">
                        {w}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {weekCitySummary.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-surface p-5 text-sm text-ink-muted">
                  {t('noWeekObs')}{' '}
                  <strong dir="ltr" className="inline-block">
                    {selectedWeekStart} – {weekEnd}
                  </strong>
                  .
                </div>
              ) : (
                <div className="h-72 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={weekCitySummary}
                      margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={isNight ? '#263a31' : '#e2e8f0'}
                      />
                      <XAxis
                        dataKey="city"
                        tick={{
                          fontSize: 12,
                          fill: isNight ? '#e6ece8' : '#1f2933',
                        }}
                      />
                      <YAxis
                        tick={{
                          fontSize: 11,
                          fill: isNight ? '#a9b9b1' : '#4b5b67',
                        }}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val) =>
                          `PKR ${Number(val).toLocaleString()} (${displayUnit})`
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="avgPrice"
                        name={`Weekly Avg (${unitHeading})`}
                        fill={isNight ? '#52b788' : '#1b4332'}
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="maxPrice"
                        name="Weekly High"
                        fill={isNight ? '#e5c158' : '#c59b27'}
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: MULTI-MONTH & CUSTOM DATE RANGE */}
          {section === 'range' && (
            <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    {selectedCropLabel}
                    {lang === 'ur' && selectedCrop?.nameEn
                      ? ` (${selectedCrop.nameEn})`
                      : selectedCrop?.nameUr
                        ? ` (${selectedCrop.nameUr})`
                        : ''}{' '}
                    &mdash; {unitHeading}
                  </h2>
                  <p className="text-xs text-ink-muted">{t('rangeDesc')}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                  {(
                    [
                      { id: '30d', label: t('preset30d') },
                      { id: '90d', label: t('preset90d') },
                      { id: '180d', label: t('preset180d') },
                      { id: '1y', label: t('preset1y') },
                      { id: 'custom', label: t('presetCustom') },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setRangePreset(p.id)}
                      className={`rounded-md px-3 py-1.5 transition-colors ${
                        rangePreset === p.id
                          ? 'bg-agri-800 text-white'
                          : 'bg-slate-100 text-ink-muted hover:text-ink'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {rangePreset === 'custom' && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface p-3 text-xs">
                  <label className="flex items-center gap-2 font-medium text-ink">
                    {t('fromLabel')}
                    <input
                      type="date"
                      value={customFrom}
                      onChange={(e) => setCustomFrom(e.target.value)}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                    />
                  </label>
                  <label className="flex items-center gap-2 font-medium text-ink">
                    {t('toLabel')}
                    <input
                      type="date"
                      value={customTo}
                      onChange={(e) => setCustomTo(e.target.value)}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                    />
                  </label>
                </div>
              )}

              {rangeChartData.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-surface p-5 text-sm text-ink-muted">
                  {t('noRangeObs')}
                </div>
              ) : (
                <div className="h-80 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={rangeChartData}
                      margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={isNight ? '#263a31' : '#e2e8f0'}
                      />
                      <XAxis
                        dataKey="date"
                        tick={{
                          fontSize: 11,
                          fill: isNight ? '#a9b9b1' : '#4b5b67',
                        }}
                      />
                      <YAxis
                        tick={{
                          fontSize: 11,
                          fill: isNight ? '#a9b9b1' : '#4b5b67',
                        }}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val) =>
                          `PKR ${Number(val).toLocaleString()} (${displayUnit})`
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      {rangeCities.map((city, idx) => (
                        <Line
                          key={city}
                          type="monotone"
                          dataKey={city}
                          stroke={lineColors[idx % lineColors.length]}
                          strokeWidth={2.25}
                          dot={{ r: 3 }}
                          connectNulls
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          )}

          {/* Statistical 30-Day Price Outlook & Marketplace Supply/Demand */}
          {(trendProjection || supplyDemand.length > 0) && (
            <section className="grid gap-4 lg:grid-cols-2">
              {trendProjection && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                      <TrendingUp className="h-4 w-4 text-agri-700" />
                      <span>
                        {lang === 'ur'
                          ? '30 دن کا شماریاتی رجحان (غیر یقینی حد کے ساتھ)'
                          : '30-Day Statistical Trend Outlook (Estimate Only)'}
                      </span>
                    </h3>
                    <span
                      dir="ltr"
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        trendProjection.changePct > 0
                          ? 'bg-agri-100 text-agri-800'
                          : trendProjection.changePct < 0
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-100 text-ink-muted'
                      }`}
                    >
                      {trendProjection.changePct > 0 ? '+' : ''}
                      {trendProjection.changePct}%
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-surface p-3 text-xs">
                    <div>
                      <p className="text-ink-muted">
                        {lang === 'ur' ? 'حالیہ اوسط' : 'Latest Avg'}
                      </p>
                      <p className="mt-0.5 font-bold tabular-nums text-ink">
                        <span dir="ltr">
                          PKR {trendProjection.latestAvg.toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-muted">
                        {lang === 'ur' ? 'ممکنہ حد (کم)' : 'Low Band'}
                      </p>
                      <p className="mt-0.5 font-bold tabular-nums text-ink-muted">
                        <span dir="ltr">
                          PKR {trendProjection.low.toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-muted">
                        {lang === 'ur' ? 'ممکنہ حد (زیادہ)' : 'High Band'}
                      </p>
                      <p className="mt-0.5 font-bold tabular-nums text-agri-800">
                        <span dir="ltr">
                          PKR {trendProjection.high.toLocaleString()}
                        </span>
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-ink-muted">
                    {lang === 'ur'
                      ? `گزشتہ ${trendProjection.pointsUsed} تصدیق شدہ تاریخوں (${trendProjection.latestDate} تک) کے لکیری رجحان پر مبنی تخمینہ۔ یہ کوئی ضمانت نہیں — حقیقی منڈی ریٹ موسم اور طلب کے مطابق بدل سکتے ہیں۔`
                      : `Linear trend extrapolation across ${trendProjection.pointsUsed} verified historical dates (through ${trendProjection.latestDate}) with ±80% residual uncertainty band. Estimate only — not a price guarantee.`}
                  </p>
                </div>
              )}

              {supplyDemand.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                    <Activity className="h-4 w-4 text-agri-700" />
                    <span>
                      {lang === 'ur'
                        ? 'مارکیٹ پلیس طلب اور رسد انٹیلی جنس'
                        : 'Marketplace Supply & Demand Intelligence'}
                    </span>
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {lang === 'ur'
                      ? 'دستیاب کسان فہرستوں اور فعال خریدار پیشکشوں کا موازنہ'
                      : 'Live comparison of published farmer supply vs. active buyer offers'}
                  </p>
                  <div className="mt-3 space-y-2">
                    {supplyDemand.slice(0, 4).map((sd) => (
                      <div
                        key={sd.cropId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-surface px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-ink">
                            {lang === 'ur' && sd.cropNameUr
                              ? sd.cropNameUr
                              : sd.cropNameEn}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {lang === 'ur' ? 'رسد:' : 'Supply:'}{' '}
                            <span dir="ltr" className="font-semibold text-ink">
                              {sd.availableSupplyMaunds} maunds ({sd.activeListings})
                            </span>{' '}
                            &middot; {lang === 'ur' ? 'طلب:' : 'Demand:'}{' '}
                            <span dir="ltr" className="font-semibold text-agri-800">
                              {sd.requestedDemandMaunds} maunds ({sd.openBuyerOffers})
                            </span>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            sd.signal === 'High Demand'
                              ? 'bg-agri-100 text-agri-800'
                              : sd.signal === 'Balanced'
                                ? 'bg-gold-100 text-gold-600'
                                : 'bg-slate-200 text-ink-muted'
                          }`}
                        >
                          {sd.signal}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Period-over-Period % Change Badges */}
          {cityChangeStats.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                    <TrendingUp className="h-4 w-4 text-agri-700" />
                    <span>{t('trendsChangeTitle')}</span>
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {t('trendsChangeSubtitle')}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {cityChangeStats.map((item) => {
                  const isUp = item.deltaPct > 0;
                  const isDown = item.deltaPct < 0;
                  const badgeClass = isUp
                    ? 'bg-agri-100 text-agri-800'
                    : isDown
                      ? 'bg-red-100 text-red-700'
                      : 'bg-slate-100 text-ink-muted';
                  return (
                    <div
                      key={item.city}
                      className="rounded-xl border border-slate-200 bg-surface p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink">{item.city}</span>
                        <span
                          dir="ltr"
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeClass}`}
                        >
                          {isUp ? '▲ +' : isDown ? '▼ ' : '• '}
                          {item.deltaPct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1.5 font-semibold tabular-nums text-agri-800">
                        <span dir="ltr">
                          PKR {item.latestPrice.toLocaleString()}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-ink-muted">
                        <span dir="ltr">
                          vs PKR {item.prevPrice.toLocaleString()} ({item.prevDate})
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Period Summary KPIs */}
          {summaryStats && (
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-ink-muted">
                  {t('lowestLabel')} ({displayUnit})
                </p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-ink">
                  <span dir="ltr">PKR {summaryStats.min.toLocaleString()}</span>
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-ink-muted">
                  {t('averageLabel')} ({displayUnit})
                </p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-agri-800">
                  <span dir="ltr">PKR {summaryStats.avg.toLocaleString()}</span>
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-ink-muted">
                  {t('highestLabel')} ({displayUnit})
                </p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-ink">
                  <span dir="ltr">PKR {summaryStats.max.toLocaleString()}</span>
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-ink-muted">
                  {t('observationsShown')}
                </p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-ink">
                  {summaryStats.count}
                </p>
              </div>
            </section>
          )}

          {/* Fallback Provenance Table for the Active Section */}
          {activeRows.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-ink">
                {t('datedTableTitle')} ({activeRows.length} {t('recordsLabel')})
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">{unitHeading}</p>
              <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-start text-xs">
                  <thead className="sticky top-0 border-b border-slate-200 bg-surface text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-3 py-2.5 text-start">{t('colObservedDate')}</th>
                      <th className="px-3 py-2.5 text-start">{t('colMarketCity')}</th>
                      <th className="px-3 py-2.5 text-start">{t('gradeLabel')}</th>
                      <th className="px-3 py-2.5 text-end">{unitHeading}</th>
                      <th className="px-3 py-2.5 text-end">{t('colOriginalQuote')}</th>
                      <th className="px-3 py-2.5 text-start">{t('sourceLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...activeRows].reverse().map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap px-3 py-2.5 font-medium tabular-nums text-ink">
                          <span dir="ltr">{r.observedAt.slice(0, 10)}</span>
                        </td>
                        <td className="px-3 py-2.5 text-ink">
                          {r.mandi.name} ({r.mandi.city})
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">{r.grade}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-end font-semibold tabular-nums text-agri-800">
                          <span dir="ltr">
                            PKR{' '}
                            {Math.round(
                              r.normalizedPricePerKg * multiplier,
                            ).toLocaleString()}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-end tabular-nums text-ink-muted">
                          <span dir="ltr">
                            PKR {r.price.toLocaleString()} / {r.unit.unitCode}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">{r.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
