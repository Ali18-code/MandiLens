import { BellRing } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../components/ToastContext';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  apiClient,
  type Crop,
  type Mandi,
  type PriceAlertItem,
} from '../../services/apiClient';

interface PriceAlertsPanelProps {
  crops: Crop[];
  mandis: Mandi[];
}

export function PriceAlertsPanel({ crops, mandis }: PriceAlertsPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { lang, t } = useI18n();

  const [alerts, setAlerts] = useState<PriceAlertItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cropId, setCropId] = useState<string>('');
  const [mandiId, setMandiId] = useState<string>('');
  const [conditionType, setConditionType] = useState<'above' | 'below'>('above');
  const [unitCode, setUnitCode] = useState<'maund' | 'kg'>('maund');
  const [targetPrice, setTargetPrice] = useState<string>('3000');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!cropId && crops.length > 0) {
      const wheat = crops.find((c) => c.nameEn === 'Wheat') ?? crops[0];
      setCropId(String(wheat.id));
    }
  }, [crops, cropId]);

  const loadAlerts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await apiClient.getPriceAlerts();
      setAlerts(data);
    } catch {
      // non-blocking
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!cropId || !targetPrice) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const created = await apiClient.createPriceAlert({
        cropId: Number(cropId),
        mandiId: mandiId ? Number(mandiId) : undefined,
        conditionType,
        unitCode,
        targetPrice: Number(targetPrice),
      });
      setAlerts((prev) => [created, ...prev]);
      const msg = created.triggeredNow
        ? t('alertsCreatedMatched')
        : t('alertsCreatedSaved');
      setNotice(msg);
      showToast(msg, 'success');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create price alert.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: number) => {
    setError(null);
    try {
      const updated = await apiClient.togglePriceAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update alert.');
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      await apiClient.deletePriceAlert(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete alert.');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <BellRing className="h-5 w-5 text-agri-700" />
            <span>{t('alertsTitle')}</span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">{t('alertsSubtitle')}</p>
        </div>
        {!user && (
          <Link
            to="/login"
            className="rounded-lg bg-agri-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-agri-700"
          >
            {t('navLogin')}
          </Link>
        )}
      </div>

      {!user ? (
        <p className="mt-3 rounded-lg bg-surface px-4 py-3 text-xs text-ink-muted">
          {t('alertsSignInPrompt')}
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-agri-700/30 bg-agri-100 px-3.5 py-2.5 text-xs text-agri-900">
              {notice}
            </div>
          )}

          <form
            onSubmit={(e) => void handleCreate(e)}
            className="grid gap-2.5 rounded-xl border border-slate-200 bg-surface p-3.5 sm:grid-cols-2 lg:grid-cols-6"
          >
            <select
              aria-label={t('labelCrop')}
              value={cropId}
              onChange={(e) => setCropId(e.target.value)}
              required
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'ur' && c.nameUr
                    ? `${c.nameUr} (${c.nameEn})`
                    : c.nameEn}
                </option>
              ))}
            </select>

            <select
              aria-label={t('allMandis')}
              value={mandiId}
              onChange={(e) => setMandiId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="">{t('alertsAnyMandi')}</option>
              {mandis.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.city})
                </option>
              ))}
            </select>

            <select
              aria-label="Alert condition"
              value={conditionType}
              onChange={(e) =>
                setConditionType(e.target.value as 'above' | 'below')
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="above">{t('alertsConditionAbove')}</option>
              <option value="below">{t('alertsConditionBelow')}</option>
            </select>

            <input
              type="number"
              required
              min="1"
              step="any"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder={t('alertsTargetPlaceholder')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            />

            <select
              aria-label={t('labelSaleUnit')}
              value={unitCode}
              onChange={(e) => setUnitCode(e.target.value as 'maund' | 'kg')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="maund">{t('unitMaundBtn')}</option>
              <option value="kg">{t('unitKgBtn')}</option>
            </select>

            <button
              type="submit"
              disabled={saving}
              className="btn-3d rounded-lg bg-agri-800 px-3 py-2 text-xs font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
            >
              {saving ? t('alertsCreating') : t('alertsCreateBtn')}
            </button>
          </form>

          {loading ? (
            <p className="text-xs text-ink-muted">...</p>
          ) : alerts.length === 0 ? (
            <p className="text-xs text-ink-muted">{t('alertsEmpty')}</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {alerts.map((a) => {
                const cropLabel =
                  lang === 'ur' && a.cropNameUr ? a.cropNameUr : a.cropNameEn;
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {cropLabel} &middot;{' '}
                        {a.mandiCity ?? t('alertsAnyMandi')}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {a.conditionType === 'above'
                          ? t('alertsConditionAbove')
                          : t('alertsConditionBelow')}{' '}
                        <strong dir="ltr" className="inline-block text-agri-800">
                          PKR {a.targetPrice.toLocaleString()} / {a.unitCode}
                        </strong>
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            a.active
                              ? 'bg-agri-100 text-agri-800'
                              : 'bg-slate-200 text-ink-muted'
                          }`}
                        >
                          {a.active ? t('alertsActive') : t('alertsPaused')}
                        </span>
                        {a.lastTriggeredAt && (
                          <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-600">
                            {t('alertsTriggeredBadge')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggle(a.id)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-slate-50"
                      >
                        {a.active ? t('alertsPause') : t('alertsResume')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(a.id)}
                        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                      >
                        {t('alertsDelete')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
