import { Printer } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PriceAlertsPanel } from '../features/alerts/PriceAlertsPanel';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type Crop,
  type Mandi,
  type MarketPriceObservation,
  type PriceObservationStatus,
} from '../services/apiClient';

function statusBadgeClass(status: PriceObservationStatus): string {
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

export function MarketPricesPage() {
  const { lang, t } = useI18n();
  const [searchParams] = useSearchParams();
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [prices, setPrices] = useState<MarketPriceObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters (support deep-linking via ?cropId=&mandiId=)
  const [cropId, setCropId] = useState(searchParams.get('cropId') || '');
  const [mandiId, setMandiId] = useState(searchParams.get('mandiId') || '');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    const qCrop = searchParams.get('cropId');
    const qMandi = searchParams.get('mandiId');
    if (qCrop !== null) setCropId(qCrop);
    if (qMandi !== null) setMandiId(qMandi);
  }, [searchParams]);
  const [grade, setGrade] = useState('');
  const [status, setStatus] = useState<'' | PriceObservationStatus>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [latestOnly, setLatestOnly] = useState(true);

  // History modal/panel
  const [historyCrop, setHistoryCrop] = useState<{
    cropId: number;
    name: string;
  } | null>(null);
  const [historyRows, setHistoryRows] = useState<MarketPriceObservation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getMarketPrices({
        cropId: cropId ? Number(cropId) : undefined,
        mandiId: mandiId ? Number(mandiId) : undefined,
        grade: grade.trim() || undefined,
        status: status || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        latestOnly,
      });
      setPrices(data);
      setVisibleCount(12);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load market price observations.',
      );
    } finally {
      setLoading(false);
    }
  }, [cropId, mandiId, grade, status, fromDate, toDate, latestOnly]);

  useEffect(() => {
    void Promise.all([apiClient.getCrops(), apiClient.getMandis()])
      .then(([c, m]) => {
        setCrops(c);
        setMandis(m);
      })
      .catch(() => {
        // filter lists optional fallback
      });
  }, []);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  const openHistory = async (targetCropId: number, name: string) => {
    setHistoryCrop({ cropId: targetCropId, name });
    setLoadingHistory(true);
    try {
      const rows = await apiClient.getMarketPriceHistory({
        cropId: targetCropId,
        includeUnverified: false,
      });
      setHistoryRows(rows);
    } catch {
      setHistoryRows([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const exportCsv = () => {
    if (prices.length === 0) return;
    const headers = [
      'Crop',
      'Mandi',
      'City',
      'Grade',
      'Price (PKR)',
      'Unit',
      'Normalized PKR/kg',
      'Observed Date',
      'Status',
      'Source',
    ];
    const escape = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(','),
      ...prices.map((p) =>
        [
          p.crop.nameEn,
          p.mandi.name,
          p.mandi.city,
          p.grade,
          p.price,
          p.unit.unitLabel,
          p.normalizedPricePerKg.toFixed(2),
          p.observedAt.slice(0, 10),
          p.status,
          p.source,
        ]
          .map(escape)
          .join(','),
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mandilens-prices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusLabel = (s: PriceObservationStatus) => {
    switch (s) {
      case 'verified':
        return t('statusVerified');
      case 'pending':
        return t('statusPending');
      case 'flagged':
        return t('statusFlagged');
      case 'rejected':
        return t('statusRejected');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink">{t('pricesTitle')}</h1>
            <p className="mt-1 text-sm text-ink-muted">{t('pricesSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              disabled={prices.length === 0}
              onClick={exportCsv}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 disabled:opacity-50"
            >
              {t('exportCsv')} ({prices.length})
            </button>
            <button
              type="button"
              disabled={prices.length === 0}
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-agri-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-agri-700 disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{t('printPdfSheet')}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-agri-700/20 bg-agri-100/70 px-4 py-2.5 text-xs text-ink">
          <strong>{t('pricesNoticeLabel')}</strong> {t('pricesNotice')}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            aria-label={t('allCrops')}
            value={cropId}
            onChange={(e) => setCropId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('allCrops')}</option>
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'ur' && c.nameUr
                  ? `${c.nameUr} (${c.nameEn})`
                  : `${c.nameEn}${c.nameUr ? ` (${c.nameUr})` : ''}`}
              </option>
            ))}
          </select>

          <select
            aria-label={t('allMandis')}
            value={mandiId}
            onChange={(e) => setMandiId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('allMandis')}</option>
            {mandis.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.city}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder={t('gradePlaceholder')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />

          <select
            aria-label={t('allPublicStatuses')}
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as '' | PriceObservationStatus)
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('allPublicStatuses')}</option>
            <option value="verified">{t('statusVerified')}</option>
            <option value="pending">{t('statusPending')}</option>
            <option value="flagged">{t('statusFlagged')}</option>
          </select>

          <input
            type="date"
            aria-label={t('fromLabel')}
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />

          <input
            type="date"
            aria-label={t('toLabel')}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={latestOnly}
              onChange={(e) => setLatestOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            {t('latestOnlyLabel')}
          </label>
          <button
            type="button"
            onClick={() => {
              setCropId('');
              setMandiId('');
              setGrade('');
              setStatus('');
              setFromDate('');
              setToDate('');
              setLatestOnly(true);
            }}
            className="text-xs font-semibold text-agri-700 hover:underline"
          >
            {t('resetFilters')}
          </button>
        </div>
      </section>

      <PriceAlertsPanel crops={crops} mandis={mandis} />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton-shimmer h-44 rounded-xl" />
          ))}
        </div>
      ) : prices.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
          {t('noPricesFound')}
        </div>
      ) : (
        <>
        <div className="grid gap-4 md:grid-cols-2">
          {prices.slice(0, visibleCount).map((item) => {
            const primaryCropName =
              lang === 'ur' && item.crop.nameUr
                ? item.crop.nameUr
                : item.crop.nameEn;
            const secondaryCropName =
              lang === 'ur' && item.crop.nameUr
                ? item.crop.nameEn
                : item.crop.nameUr;
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-ink">
                      {primaryCropName}
                      {secondaryCropName && (
                        <span className="ms-2 text-sm font-medium text-agri-700">
                          ({secondaryCropName})
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-ink-muted">
                      {item.mandi.name} &middot; {item.mandi.city}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(item.status)}`}
                    >
                      {statusLabel(item.status)}
                    </span>
                    {item.isStale ? (
                      <span
                        dir="ltr"
                        className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700"
                      >
                        {item.ageDays}d
                      </span>
                    ) : (
                      <span
                        dir="ltr"
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-ink-muted"
                      >
                        {item.freshnessLabel} ({item.ageDays}d)
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-surface px-4 py-3">
                  <div dir="ltr">
                    <span className="text-2xl font-bold text-agri-800">
                      PKR {item.price.toLocaleString()}
                    </span>
                    <span className="ms-1.5 text-sm text-ink-muted">
                      / {item.unit.unitLabel}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted">
                    {t('normalizedLabel')}:{' '}
                    <strong dir="ltr" className="inline-block text-ink">
                      PKR {item.normalizedPricePerKg.toFixed(2)} / kg
                    </strong>
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-ink-muted">
                  <div>
                    <dt className="inline font-medium text-ink">
                      {t('gradeLabel')}:
                    </dt>{' '}
                    <dd className="inline">{item.grade}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-ink">
                      {t('observedLabel')}:
                    </dt>{' '}
                    <dd dir="ltr" className="inline-block">
                      {new Date(item.observedAt).toLocaleDateString()}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="inline font-medium text-ink">
                      {t('sourceLabel')}:
                    </dt>{' '}
                    <dd className="inline">{item.source}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="inline font-medium text-ink">
                      {t('enteredByLabel')}:
                    </dt>{' '}
                    <dd className="inline">
                      {item.enteredBy.name} ({item.enteredBy.role})
                    </dd>
                  </div>
                </dl>

                {item.reviewNote && (
                  <p className="mt-2 rounded-md bg-slate-50 px-3 py-1.5 text-xs text-ink-muted">
                    {t('reviewNoteLabel')}: {item.reviewNote}
                  </p>
                )}

                <div className="mt-auto pt-3">
                  <div className="flex justify-end border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        void openHistory(item.cropId, primaryCropName)
                      }
                      className="text-xs font-semibold text-agri-800 hover:underline"
                    >
                      {t('viewHistory')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {prices.length > visibleCount && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 12)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-slate-50"
            >
              {lang === 'ur'
                ? `مزید دکھائیں (${prices.length - visibleCount} باقی)`
                : `Load More (${prices.length - visibleCount} remaining)`}
            </button>
          </div>
        )}
        </>
      )}

      {historyCrop && (
        <section className="rounded-2xl border border-agri-700/30 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">
                {t('historyTitle')} — {historyCrop.name}
              </h2>
              <p className="text-xs text-ink-muted">{t('historySubtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryCrop(null)}
              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-semibold text-ink hover:bg-slate-50"
            >
              {t('close')}
            </button>
          </div>

          {loadingHistory ? (
            <p className="mt-4 text-sm text-ink-muted">
              {t('loadingHistory')}
            </p>
          ) : historyRows.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              {t('noHistoryFound')} {historyCrop.name}.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-start text-xs">
                <thead className="border-b border-slate-200 bg-surface/80 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('colObservedDate')}</th>
                    <th className="px-3 py-2.5 text-start">{t('colMandi')}</th>
                    <th className="px-3 py-2.5 text-start">{t('gradeLabel')}</th>
                    <th className="px-3 py-2.5 text-end">{t('colPriceUnit')}</th>
                    <th className="px-3 py-2.5 text-end">PKR / kg</th>
                    <th className="px-3 py-2.5 text-start">{t('sourceLabel')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyRows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap px-3 py-2.5 font-medium tabular-nums text-ink">
                        <span dir="ltr">
                          {new Date(row.observedAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-ink">
                        {row.mandi.name} ({row.mandi.city})
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">{row.grade}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-end font-semibold tabular-nums text-agri-800">
                        <span dir="ltr">
                          PKR {row.price.toLocaleString()} / {row.unit.unitLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-end tabular-nums text-ink-muted">
                        <span dir="ltr">
                          PKR {row.normalizedPricePerKg.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">{row.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
