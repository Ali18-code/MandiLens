import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type MarketPriceObservation,
} from '../services/apiClient';

export function MarketTicker() {
  const { lang, t } = useI18n();
  const [items, setItems] = useState<MarketPriceObservation[]>([]);

  useEffect(() => {
    void apiClient
      .getMarketPrices({ status: 'verified', latestOnly: true })
      .then((rows) => {
        // Keep up to 12 diverse verified observations across cities/crops
        setItems(rows.slice(0, 12));
      })
      .catch(() => {
        // fail quietly if backend is offline
      });
  }, []);

  if (items.length === 0) return null;

  // Duplicate list for seamless infinite marquee loop
  const looped = [...items, ...items];

  return (
    <div
      className="no-print border-b border-slate-200 bg-agri-900 text-white"
      aria-label="Latest verified Pakistani mandi rates"
    >
      <div className="mx-auto flex max-w-6xl items-center overflow-hidden px-4 py-1.5 sm:px-6">
        <span className="me-3 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gold-500/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-gold-100">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {t('tickerLiveLabel')}
        </span>

        <div className="relative flex-1 overflow-hidden" dir="ltr">
          <div className="ticker-track gap-6">
            {looped.map((obs, idx) => {
              const cropName =
                lang === 'ur' && obs.crop.nameUr
                  ? obs.crop.nameUr
                  : obs.crop.nameEn;
              const maundPrice = Math.round(obs.normalizedPricePerKg * 40);
              return (
                <Link
                  key={`${obs.id}-${idx}`}
                  to={`/market-prices?cropId=${obs.cropId}&mandiId=${obs.mandiId}`}
                  className="inline-flex shrink-0 items-center gap-2 text-xs text-emerald-100/90 transition-colors hover:text-gold-100"
                >
                  <span className="font-semibold text-white">{cropName}</span>
                  <span className="text-emerald-200/70">· {obs.mandi.city}</span>
                  <span className="tabular-nums rounded bg-white/10 px-1.5 py-0.5 font-bold text-gold-100">
                    PKR {maundPrice.toLocaleString()}/40kg
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
