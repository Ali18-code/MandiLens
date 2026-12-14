import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { VoiceMicButton } from '../components/VoiceMicButton';
import { useAuth } from '../features/auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  resolveUploadUrl,
  type Crop,
  type CropListing,
} from '../services/apiClient';

const SAVED_SEARCHES_KEY = 'mandilens_buyer_saved_searches';

export interface SavedBuyerSearch {
  id: string;
  label: string;
  cropId: string;
  location: string;
  grade: string;
  minQuantity: string;
  maxPrice: string;
}

export function MarketplacePage() {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [searchParams] = useSearchParams();
  const [crops, setCrops] = useState<Crop[]>([]);
  const [listings, setListings] = useState<CropListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters (support URL query params from Buyer saved searches)
  const [cropId, setCropId] = useState(searchParams.get('cropId') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [grade, setGrade] = useState(searchParams.get('grade') || '');
  const [minQuantity, setMinQuantity] = useState(
    searchParams.get('minQuantity') || '',
  );
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');

  // Inline buyer offer state
  const [offerListingId, setOfferListingId] = useState<number | null>(null);
  const [offerQty, setOfferQty] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [offerDays, setOfferDays] = useState('3');
  const [offerNote, setOfferNote] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getListings({
        cropId: cropId ? Number(cropId) : undefined,
        location: location.trim() || undefined,
        grade: grade.trim() || undefined,
        minQuantity: minQuantity.trim() ? Number(minQuantity) : undefined,
        maxPrice: maxPrice.trim() ? Number(maxPrice) : undefined,
      });
      setListings(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load crop listings.',
      );
    } finally {
      setLoading(false);
    }
  }, [cropId, location, grade, minQuantity, maxPrice]);

  useEffect(() => {
    void apiClient
      .getCrops()
      .then(setCrops)
      .catch(() => {
        // optional
      });
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const openOfferForm = (listing: CropListing) => {
    setOfferListingId(listing.id);
    setOfferQty(String(listing.availableQuantity));
    setOfferPrice(String(listing.expectedPrice));
    setOfferDays('3');
    setOfferNote('');
    setError(null);
    setNotice(null);
  };

  const handleSubmitOffer = async (e: FormEvent, listing: CropListing) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const qtyNum = Number(offerQty);
    if (qtyNum <= 0 || qtyNum > listing.availableQuantity) {
      setError(
        `Offer quantity must be between 0.1 and ${listing.availableQuantity} ${listing.unit.unitCode}.`,
      );
      return;
    }

    const days = Math.max(1, Number(offerDays) || 3);
    const validUntil = new Date(
      Date.now() + days * 24 * 60 * 60 * 1000,
    ).toISOString();

    setSubmittingOffer(true);
    try {
      await apiClient.submitOffer(listing.id, {
        quantity: qtyNum,
        offeredPrice: Number(offerPrice),
        validUntil,
        note: offerNote.trim() || undefined,
      });
      setOfferListingId(null);
      setNotice(
        `Offer submitted for ${qtyNum} ${listing.unit.unitCode} of ${listing.crop.nameEn}! Track farmer responses in your Buyer Dashboard.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit offer.');
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleSaveSearch = async () => {
    const selectedCropName =
      crops.find((c) => String(c.id) === cropId)?.nameEn || 'All Crops';
    const parts = [selectedCropName];
    if (location.trim()) parts.push(location.trim());
    if (grade.trim()) parts.push(`Grade ${grade.trim()}`);
    if (maxPrice.trim()) parts.push(`≤ PKR ${maxPrice.trim()}`);

    const entry: SavedBuyerSearch = {
      id: String(Date.now()),
      label: parts.join(' · '),
      cropId,
      location: location.trim(),
      grade: grade.trim(),
      minQuantity: minQuantity.trim(),
      maxPrice: maxPrice.trim(),
    };

    if (user) {
      try {
        const created = await apiClient.createSavedItem({
          kind: 'buyer_search',
          label: entry.label,
          payload: entry as unknown as Record<string, unknown>,
        });
        entry.id = `db-${created.id}`;
      } catch {
        // fallback to localStorage
      }
    }

    try {
      const raw = localStorage.getItem(SAVED_SEARCHES_KEY);
      const prev = raw ? (JSON.parse(raw) as SavedBuyerSearch[]) : [];
      const next = [entry, ...prev].slice(0, 6);
      localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(next));
      setNotice(
        `Saved search "${entry.label}" — synced to your Buyer Dashboard.`,
      );
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink">{t('mktTitle')}</h1>
            <p className="mt-1 text-sm text-ink-muted">{t('mktSubtitle')}</p>
          </div>
          {user?.role === 'farmer' ? (
            <Link
              to="/farmer"
              className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
            >
              {t('mktPostListing')}
            </Link>
          ) : !user ? (
            <Link
              to="/login"
              className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
            >
              {t('mktSignInBuyerFarmer')}
            </Link>
          ) : null}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('mktLocationPlaceholder')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <VoiceMicButton onTranscript={(text) => setLocation(text)} />
          </div>

          <input
            type="text"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder={t('gradePlaceholder')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <input
            type="number"
            min="0"
            value={minQuantity}
            onChange={(e) => setMinQuantity(e.target.value)}
            placeholder={t('mktMinQtyPlaceholder')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={t('mktMaxPricePlaceholder')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setCropId('');
              setLocation('');
              setGrade('');
              setMinQuantity('');
              setMaxPrice('');
            }}
            className="font-semibold text-agri-700 hover:underline"
          >
            {t('resetFilters')}
          </button>
          {user?.role === 'buyer' && (
            <button
              type="button"
              onClick={() => void handleSaveSearch()}
              className="rounded-md border border-agri-800 px-3 py-1 font-semibold text-agri-800 hover:bg-agri-100"
            >
              {t('mktSaveSearch')}
            </button>
          )}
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

      {notice && (
        <div className="rounded-xl border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton-shimmer h-52 rounded-2xl" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
          {t('mktNoListings')}{' '}
          <Link to="/farmer" className="font-semibold text-agri-800 underline">
            {t('dashFarmerTitle')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {listings.map((item) => {
            const primaryName =
              lang === 'ur' && item.crop.nameUr
                ? item.crop.nameUr
                : item.crop.nameEn;
            const secondaryName =
              lang === 'ur' && item.crop.nameUr
                ? item.crop.nameEn
                : item.crop.nameUr;
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-ink">
                      <Link
                        to={`/marketplace/${item.id}`}
                        className="hover:text-agri-700 hover:underline"
                      >
                        {primaryName}
                        {secondaryName && (
                          <span className="ms-2 text-sm font-medium text-agri-700">
                            ({secondaryName})
                          </span>
                        )}
                      </Link>
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {item.location} &middot; {t('gradeLabel')} {item.grade}{' '}
                      &middot; {item.viewCount} {t('mktViews')}
                    </p>
                  </div>
                  <span className="rounded-full bg-agri-100 px-2.5 py-0.5 text-xs font-semibold text-agri-800">
                    <span dir="ltr" className="inline-block">
                      {item.availableQuantity} {item.unit.unitCode}
                    </span>{' '}
                    {t('mktAvailable')}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-surface px-4 py-3">
                  <div>
                    <span
                      dir="ltr"
                      className="inline-block text-xl font-bold text-agri-800"
                    >
                      PKR {item.expectedPrice.toLocaleString()}
                    </span>
                    <span className="ms-1.5 text-xs text-ink-muted">
                      / {item.unit.unitLabel} ({t('mktExpected')})
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted">
                    {t('mktTotalLot')}:{' '}
                    <span dir="ltr" className="inline-block">
                      {item.quantity} {item.unit.unitCode}
                    </span>
                  </div>
                </div>

                {item.photoUrls && item.photoUrls.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {item.photoUrls.slice(0, 3).map((url, idx) => (
                      <Link
                        key={url}
                        to={`/marketplace/${item.id}`}
                        className="overflow-hidden rounded-lg border border-slate-200"
                      >
                        <img
                          src={resolveUploadUrl(url)}
                          alt={`${primaryName} lot photo ${idx + 1}`}
                          loading="lazy"
                          className="h-24 w-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                      </Link>
                    ))}
                  </div>
                )}

                {item.description && (
                  <p className="mt-3 text-xs text-ink-muted">
                    {item.description}
                  </p>
                )}

                <div className="mt-3 space-y-1 text-xs text-ink-muted">
                  <p>
                    <strong className="text-ink">{t('mktSeller')}:</strong>{' '}
                    {item.farmer.name}
                    {item.farmer.farmName ? ` (${item.farmer.farmName})` : ''}{' '}
                    &middot;{' '}
                    <span className="capitalize">
                      {item.farmer.verificationStatus}
                    </span>
                  </p>
                  {item.farmer.phone && (
                    <p>
                      <strong className="text-ink">{t('mktContact')}:</strong>{' '}
                      <span dir="ltr" className="inline-block">
                        {item.farmer.phone}
                      </span>
                    </p>
                  )}
                  {item.availableFrom && (
                    <p>
                      <strong className="text-ink">
                        {t('mktAvailableFrom')}:
                      </strong>{' '}
                      <span dir="ltr" className="inline-block">
                        {item.availableFrom}
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-auto pt-4">
                  <div className="border-t border-slate-100 pt-3">
                  {user?.role === 'buyer' ? (
                    offerListingId === item.id ? (
                      <form
                        onSubmit={(e) => void handleSubmitOffer(e, item)}
                        className="space-y-3 rounded-xl border border-agri-700/20 bg-surface p-3.5"
                      >
                        <div className="grid grid-cols-3 items-end gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-ink">
                              {t('labelQuantity')} ({item.unit.unitCode})
                            </label>
                            <input
                              type="number"
                              required
                              min="0.1"
                              max={item.availableQuantity}
                              step="any"
                              value={offerQty}
                              onChange={(e) => setOfferQty(e.target.value)}
                              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-ink">
                              PKR/{item.unit.unitCode}
                            </label>
                            <input
                              type="number"
                              required
                              min="1"
                              step="any"
                              value={offerPrice}
                              onChange={(e) => setOfferPrice(e.target.value)}
                              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-ink">
                              {t('mktOfferValidDays')}
                            </label>
                            <input
                              type="number"
                              required
                              min="1"
                              max="30"
                              value={offerDays}
                              onChange={(e) => setOfferDays(e.target.value)}
                              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                        <input
                          type="text"
                          value={offerNote}
                          onChange={(e) => setOfferNote(e.target.value)}
                          placeholder={t('mktOfferNotePlaceholder')}
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={submittingOffer}
                            className="rounded-md bg-agri-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
                          >
                            {submittingOffer
                              ? t('mktSubmitting')
                              : t('mktSubmitBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setOfferListingId(null)}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-ink"
                          >
                            {t('mktCancel')}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openOfferForm(item)}
                          className="rounded-lg bg-agri-800 px-4 py-2 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          {t('mktSubmitOffer')}
                        </button>
                        <Link
                          to={`/marketplace/${item.id}`}
                          className="text-xs font-semibold text-agri-800 hover:underline"
                        >
                          {t('mktFullDetails')}
                        </Link>
                      </div>
                    )
                  ) : !user ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to="/login"
                        className="text-xs font-semibold text-agri-800 hover:underline"
                      >
                        {t('mktSignInBuyerOffer')}
                      </Link>
                      <Link
                        to={`/marketplace/${item.id}`}
                        className="text-xs font-semibold text-ink-muted hover:text-ink hover:underline"
                      >
                        {t('mktViewDetails')}
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-ink-muted">
                        {t('mktBuyerOnlyNote')}
                      </p>
                      <Link
                        to={`/marketplace/${item.id}`}
                        className="text-xs font-semibold text-agri-800 hover:underline"
                      >
                        {t('mktFullDetails')}
                      </Link>
                    </div>
                  )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
