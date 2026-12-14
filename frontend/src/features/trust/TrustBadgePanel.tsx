import { Flag, ShieldCheck, Star } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../components/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  apiClient,
  type TrustScoreResponse,
  type UserReviewItem,
} from '../../services/apiClient';
import { useAuth } from '../auth/AuthContext';

interface TrustBadgePanelProps {
  userId: number;
  reportTarget?: {
    targetType: 'listing' | 'offer' | 'user';
    targetId: number;
  };
}

export function TrustBadgePanel({
  userId,
  reportTarget,
}: TrustBadgePanelProps) {
  const { user } = useAuth();
  const { lang } = useI18n();
  const { showToast } = useToast();

  const [trust, setTrust] = useState<TrustScoreResponse | null>(null);
  const [reviews, setReviews] = useState<UserReviewItem[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void Promise.all([
      apiClient.getTrustScore(userId).catch(() => null),
      apiClient.getUserReviews(userId).catch(() => []),
    ]).then(([tData, rData]) => {
      setTrust(tData);
      setReviews(rData);
    });
  }, [userId]);

  if (!trust) return null;

  const tierClass =
    trust.tier === 'High Trust'
      ? 'bg-agri-100 text-agri-800'
      : trust.tier === 'Standard'
        ? 'bg-gold-100 text-gold-600'
        : 'bg-red-100 text-red-700';

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reason.trim()) return;
    setSubmitting(true);
    try {
      await apiClient.createDispute({
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reason: reason.trim(),
        details: details.trim() || undefined,
      });
      setReason('');
      setDetails('');
      setShowReport(false);
      showToast(
        lang === 'ur'
          ? 'رپورٹ ایڈمن جائزے کے لیے جمع ہو گئی۔'
          : 'Report submitted for administrator moderation.',
        'success',
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to submit report.',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-surface p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-agri-100 text-agri-800">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">
              {lang === 'ur' ? 'شفاف اعتماد اسکور' : 'Explainable Trust Score'}:{' '}
              <span dir="ltr" className="tabular-nums text-agri-800">
                {trust.score}/100
              </span>
            </p>
            <p className="text-[11px] text-ink-muted">
              {trust.completedTransactions}{' '}
              {lang === 'ur' ? 'مکمل سودے' : 'completed deals'} &middot;{' '}
              {trust.averageRating !== null
                ? `${trust.averageRating}/5 (${trust.reviewCount})`
                : lang === 'ur'
                  ? 'ابھی کوئی تبصرہ نہیں'
                  : 'No reviews yet'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tierClass}`}
          >
            {trust.tier}
          </span>
          {reportTarget && user && user.id !== userId && (
            <button
              type="button"
              onClick={() => setShowReport((p) => !p)}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
            >
              <Flag className="h-3 w-3" />
              <span>{lang === 'ur' ? 'رپورٹ کریں' : 'Report'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Explainable Score Factors */}
      <div className="grid gap-1.5 sm:grid-cols-2">
        {trust.factors.map((f) => (
          <div
            key={f.label}
            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{f.label}</p>
              <p className="truncate text-[10px] text-ink-muted">{f.detail}</p>
            </div>
            <span
              dir="ltr"
              className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                f.points > 0
                  ? 'text-agri-800'
                  : f.points < 0
                    ? 'text-red-700'
                    : 'text-ink-muted'
              }`}
            >
              {f.points > 0 ? `+${f.points}` : f.points}
            </span>
          </div>
        ))}
      </div>

      {showReport && (
        <form
          onSubmit={(e) => void handleReportSubmit(e)}
          className="space-y-2 rounded-lg border border-red-200 bg-white p-3"
        >
          <p className="font-bold text-red-800">
            {lang === 'ur'
              ? 'مشکوک فہرست یا تنازعہ کی رپورٹ'
              : 'Report Suspicious Activity or Dispute'}
          </p>
          <input
            type="text"
            required
            minLength={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              lang === 'ur'
                ? 'وجہ (مثلاً غلط قیمت، جعلی مقدار، معاہدے کی خلاف ورزی)'
                : 'Reason (e.g. misleading quantity, suspicious pricing, dispute)'
            }
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <textarea
            rows={2}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={
              lang === 'ur' ? 'اضافی تفصیلات (اختیاری)' : 'Additional details (optional)'
            }
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {submitting
                ? '...'
                : lang === 'ur'
                  ? 'رپورٹ جمع کریں'
                  : 'Submit Report'}
            </button>
            <button
              type="button"
              onClick={() => setShowReport(false)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-ink"
            >
              {lang === 'ur' ? 'منسوخ' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      {reviews.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3">
          <p className="font-bold text-ink">
            {lang === 'ur'
              ? `تصدیق شدہ تجزیے (${reviews.length})`
              : `Verified Post-Transaction Reviews (${reviews.length})`}
          </p>
          {reviews.slice(0, 3).map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">
                  {r.reviewer.name}{' '}
                  <span className="font-normal capitalize text-ink-muted">
                    ({r.reviewer.role})
                  </span>
                </span>
                <span className="inline-flex items-center gap-0.5 text-gold-600">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-current"
                    />
                  ))}
                </span>
              </div>
              {r.comment && (
                <p className="mt-1 text-[11px] text-ink-muted">{r.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
