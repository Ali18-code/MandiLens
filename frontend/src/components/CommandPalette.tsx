import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { apiClient, type Crop, type Mandi } from '../services/apiClient';
import { VoiceMicButton } from './VoiceMicButton';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const { lang, t } = useI18n();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    window.setTimeout(() => inputRef.current?.focus(), 30);

    if (!loaded) {
      void Promise.all([
        apiClient.getCrops().catch(() => []),
        apiClient.getMandis().catch(() => []),
      ]).then(([c, m]) => {
        setCrops(c);
        setMandis(m);
        setLoaded(true);
      });
    }
  }, [open, loaded]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const pages = useMemo(
    () => [
      { label: t('navHome'), to: '/', badge: 'Page' },
      { label: t('navCompare'), to: '/compare', badge: 'Profit Engine' },
      { label: t('navPrices'), to: '/market-prices', badge: 'Verified Data' },
      { label: t('navTrends'), to: '/trends', badge: 'Day / Week / Range' },
      { label: t('navMarketplace'), to: '/marketplace', badge: 'Direct Trade' },
      { label: t('navDirectory'), to: '/directory', badge: 'Map & Units' },
      { label: t('navHowItWorks'), to: '/how-it-works', badge: 'Formula' },
    ],
    [t],
  );

  const q = query.trim().toLowerCase();

  const matchedPages = useMemo(
    () =>
      pages.filter(
        (p) =>
          !q ||
          p.label.toLowerCase().includes(q) ||
          p.badge.toLowerCase().includes(q) ||
          p.to.toLowerCase().includes(q),
      ),
    [pages, q],
  );

  const matchedCrops = useMemo(
    () =>
      crops
        .filter(
          (c) =>
            !q ||
            c.nameEn.toLowerCase().includes(q) ||
            (c.nameUr?.toLowerCase().includes(q) ?? false) ||
            c.category.toLowerCase().includes(q),
        )
        .slice(0, 6),
    [crops, q],
  );

  const matchedMandis = useMemo(
    () =>
      mandis
        .filter(
          (m) =>
            !q ||
            m.name.toLowerCase().includes(q) ||
            m.city.toLowerCase().includes(q) ||
            m.district.toLowerCase().includes(q),
        )
        .slice(0, 6),
    [mandis, q],
  );

  if (!open) return null;

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  const hasAny =
    matchedPages.length > 0 ||
    matchedCrops.length > 0 ||
    matchedMandis.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSearchBtn')}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-20 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-fade-up w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('quickSearchPlaceholder')}
            className="w-full border-none bg-transparent text-sm text-ink outline-none"
          />
          <VoiceMicButton onTranscript={(text) => setQuery(text)} />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-ink-muted hover:text-ink"
          >
            Esc
          </button>
        </div>

        <div className="max-h-96 space-y-4 overflow-y-auto p-4 text-xs">
          {!hasAny && (
            <p className="py-6 text-center text-ink-muted">
              {t('quickSearchEmpty')}
            </p>
          )}

          {matchedPages.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {t('quickSearchPages')}
              </p>
              <div className="space-y-1">
                {matchedPages.map((p) => (
                  <button
                    key={p.to}
                    type="button"
                    onClick={() => go(p.to)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm font-medium text-ink transition-colors hover:bg-agri-100/70"
                  >
                    <span>{p.label}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {p.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedCrops.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {t('quickSearchCrops')}
              </p>
              <div className="grid gap-1 sm:grid-cols-2">
                {matchedCrops.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => go(`/market-prices?cropId=${c.id}`)}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-start text-xs font-medium text-ink transition-colors hover:bg-agri-100/70"
                  >
                    <span className="truncate">
                      {lang === 'ur' && c.nameUr ? c.nameUr : c.nameEn}
                      {c.nameUr && lang !== 'ur' ? ` (${c.nameUr})` : ''}
                    </span>
                    <span className="ms-2 shrink-0 text-[10px] text-agri-700">
                      {c.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedMandis.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {t('quickSearchMandis')}
              </p>
              <div className="grid gap-1 sm:grid-cols-2">
                {matchedMandis.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => go(`/directory?mandiId=${m.id}`)}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-start text-xs font-medium text-ink transition-colors hover:bg-agri-100/70"
                  >
                    <span className="truncate">{m.name}</span>
                    <span className="ms-2 shrink-0 text-[10px] text-ink-muted">
                      {m.city}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-surface px-4 py-2 text-[11px] text-ink-muted">
          <span>{t('brand')} Quick Jump</span>
          <span>{t('quickSearchHint')}</span>
        </div>
      </div>
    </div>
  );
}
