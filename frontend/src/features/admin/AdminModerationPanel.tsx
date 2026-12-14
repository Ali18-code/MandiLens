import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  apiClient,
  type CropListing,
  type DataQualityReport,
  type DisputeReportItem,
  type DisputeStatus,
  type ListingStatus,
} from '../../services/apiClient';

export function AdminModerationPanel() {
  const { lang } = useI18n();
  const { showToast } = useToast();

  const [quality, setQuality] = useState<DataQualityReport | null>(null);
  const [disputes, setDisputes] = useState<DisputeReportItem[]>([]);
  const [listings, setListings] = useState<CropListing[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dq, disp, allList] = await Promise.all([
        apiClient.getAdminDataQuality(),
        apiClient.adminListDisputes(),
        apiClient.adminListListings(),
      ]);
      setQuality(dq);
      setDisputes(disp);
      setListings(allList);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleDisputeAction = async (id: number, status: DisputeStatus) => {
    try {
      const updated = await apiClient.adminUpdateDispute(id, {
        status,
        adminNote: notes[id]?.trim() || undefined,
      });
      setDisputes((prev) => prev.map((d) => (d.id === id ? updated : d)));
      showToast(`Dispute #${id} marked ${status} (audit logged).`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update dispute.',
        'error',
      );
    }
  };

  const handleModerateListing = async (id: number, status: ListingStatus) => {
    try {
      const updated = await apiClient.adminModerateListingStatus(id, status);
      setListings((prev) => prev.map((l) => (l.id === id ? updated : l)));
      showToast(`Listing #${id} set to ${status} (audit logged).`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to moderate listing.',
        'error',
      );
    }
  };

  if (loading) {
    return (
      <div className="mt-5 space-y-4">
        <div className="skeleton-shimmer h-32 rounded-xl" />
        <div className="skeleton-shimmer h-40 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-6">
      {/* 1. Market Data Quality Monitoring */}
      {quality && (
        <div className="space-y-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>
                {lang === 'ur'
                  ? 'مارکیٹ ڈیٹا کوالٹی مانیٹرنگ'
                  : 'Market Data Quality Monitoring'}
              </span>
            </h2>
            <p className="text-xs text-ink-muted">
              {lang === 'ur'
                ? 'ڈپلیکیٹ ریکارڈز، 35% سے زیادہ قیمت کے فرق، پرانی قیمتوں اور غائب منڈیوں کی خودکار جانچ'
                : 'Automated scan for duplicate quotes, >35% price anomalies vs crop median, stale records, and mandis awaiting updates.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-surface p-3.5">
              <p className="text-[11px] font-medium uppercase text-ink-muted">
                {lang === 'ur' ? 'ڈپلیکیٹ گروپس' : 'Duplicate Groups'}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                {quality.summary.duplicateGroups}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-surface p-3.5">
              <p className="text-[11px] font-medium uppercase text-ink-muted">
                {lang === 'ur' ? 'قیمت بے ضابطگیاں (>35%)' : 'Price Anomalies (>35%)'}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-amber-700">
                {quality.summary.priceAnomalies}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-surface p-3.5">
              <p className="text-[11px] font-medium uppercase text-ink-muted">
                {lang === 'ur' ? 'پرانی تصدیق شدہ قیمتیں' : 'Stale Verified (>7d)'}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                {quality.summary.staleVerifiedCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-surface p-3.5">
              <p className="text-[11px] font-medium uppercase text-ink-muted">
                {lang === 'ur' ? 'بغیر ڈیٹا منڈیاں' : 'Mandis Missing Updates'}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-agri-800">
                {quality.summary.mandisMissingUpdatesCount}
              </p>
            </div>
          </div>

          {quality.anomalies.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-amber-200">
              <table className="w-full border-collapse text-start text-xs">
                <thead className="border-b border-amber-200 bg-amber-50 text-[11px] font-semibold uppercase text-amber-900">
                  <tr>
                    <th className="px-3 py-2 text-start">ID</th>
                    <th className="px-3 py-2 text-start">Crop</th>
                    <th className="px-3 py-2 text-start">Mandi</th>
                    <th className="px-3 py-2 text-end">Observed / kg</th>
                    <th className="px-3 py-2 text-end">Median / kg</th>
                    <th className="px-3 py-2 text-end">Deviation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {quality.anomalies.map((a) => (
                    <tr key={a.observationId}>
                      <td className="px-3 py-2 font-mono">#{a.observationId}</td>
                      <td className="px-3 py-2 font-medium text-ink">{a.crop}</td>
                      <td className="px-3 py-2 text-ink-muted">{a.mandi}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        <span dir="ltr">PKR {a.pricePerKg}</span>
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-ink-muted">
                        <span dir="ltr">PKR {a.medianPerKg}</span>
                      </td>
                      <td className="px-3 py-2 text-end font-bold tabular-nums text-red-700">
                        <span dir="ltr">
                          {a.deviationPct > 0 ? `+${a.deviationPct}%` : `${a.deviationPct}%`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 2. Reported Listings & Disputes Queue */}
      <div className="space-y-3 border-t border-slate-200 pt-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <ShieldAlert className="h-4 w-4 text-red-700" />
          <span>
            {lang === 'ur'
              ? `رپورٹ کردہ تنازعات اور شکایات (${disputes.length})`
              : `Reported Listings & Disputes (${disputes.length})`}
          </span>
        </h2>

        {disputes.length === 0 ? (
          <p className="text-xs text-ink-muted">
            {lang === 'ur'
              ? 'کوئی فعال شکایت یا تنازعہ موجود نہیں۔'
              : 'No user reports or disputes filed yet.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {disputes.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-200 bg-surface p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-ink">
                      #{d.id} &middot; {d.targetType.toUpperCase()} #{d.targetId} —{' '}
                      {d.reason}
                    </span>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      Reporter: {d.reporter.name} ({d.reporter.role}) &middot;{' '}
                      {new Date(d.createdAt).toLocaleString()}
                    </p>
                    {d.details && (
                      <p className="mt-1 text-ink-muted">{d.details}</p>
                    )}
                    {d.adminNote && (
                      <p className="mt-1 font-medium text-agri-800">
                        Admin Note: {d.adminNote}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      d.status === 'resolved'
                        ? 'bg-agri-100 text-agri-800'
                        : d.status === 'open'
                          ? 'bg-red-100 text-red-700'
                          : d.status === 'investigating'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-ink-muted'
                    }`}
                  >
                    {d.status}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={notes[d.id] ?? ''}
                    onChange={(e) =>
                      setNotes((p) => ({ ...p, [d.id]: e.target.value }))
                    }
                    placeholder="Admin resolution note..."
                    className="min-w-48 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleDisputeAction(d.id, 'investigating')}
                    className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900"
                  >
                    Investigate
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDisputeAction(d.id, 'resolved')}
                    className="rounded-md bg-agri-800 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDisputeAction(d.id, 'dismissed')}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-ink"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Admin Listing Moderation */}
      <div className="space-y-3 border-t border-slate-200 pt-5">
        <h2 className="text-base font-bold text-ink">
          {lang === 'ur'
            ? `مارکیٹ پلیس فہرستوں کی نگرانی (${listings.length})`
            : `Marketplace Listing Moderation (${listings.length})`}
        </h2>

        {listings.length === 0 ? (
          <p className="text-xs text-ink-muted">No listings created yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-start text-xs">
              <thead className="border-b border-slate-200 bg-surface/80 text-[11px] font-semibold uppercase text-ink-muted">
                <tr>
                  <th className="px-3 py-2 text-start">Listing</th>
                  <th className="px-3 py-2 text-start">Farmer</th>
                  <th className="px-3 py-2 text-end">Expected Price</th>
                  <th className="px-3 py-2 text-start">Status</th>
                  <th className="px-3 py-2 text-end">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listings.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2.5 font-medium text-ink">
                      #{l.id} {l.crop.nameEn} ({l.grade}) &middot; {l.location}
                    </td>
                    <td className="px-3 py-2.5 text-ink-muted">
                      {l.farmer.name}
                    </td>
                    <td className="px-3 py-2.5 text-end font-semibold tabular-nums text-agri-800">
                      <span dir="ltr">
                        PKR {l.expectedPrice.toLocaleString()}/{l.unit.unitCode}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 capitalize">{l.status}</td>
                    <td className="px-3 py-2.5 text-end">
                      <div className="inline-flex gap-1.5">
                        {l.status === 'published' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleModerateListing(l.id, 'paused')
                            }
                            className="rounded bg-amber-100 px-2 py-1 font-semibold text-amber-900"
                          >
                            Pause
                          </button>
                        )}
                        {l.status !== 'closed' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleModerateListing(l.id, 'closed')
                            }
                            className="rounded bg-red-100 px-2 py-1 font-semibold text-red-700"
                          >
                            Close
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
