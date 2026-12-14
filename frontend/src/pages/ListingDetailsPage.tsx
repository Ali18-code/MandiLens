import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { TrustBadgePanel } from '../features/trust/TrustBadgePanel';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  resolveUploadUrl,
  type CropListing,
} from '../services/apiClient';

export function ListingDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [listing, setListing] = useState<CropListing | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Buyer offer form
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [validDays, setValidDays] = useState('3');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const numericId = Number(id);
    if (!Number.isFinite(numericId) || numericId <= 0) {
      setError('Invalid listing ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    void apiClient
      .getListingById(numericId)
      .then((data) => {
        setListing(data);
        setQty(String(data.availableQuantity));
        setPrice(String(data.expectedPrice));
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : 'Unable to load listing details.',
        ),
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleOfferSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setError(null);
    setNotice(null);

    const qtyNum = Number(qty);
    if (qtyNum <= 0 || qtyNum > listing.availableQuantity) {
      setError(
        `Offer quantity must be between 0.1 and ${listing.availableQuantity} ${listing.unit.unitCode}.`,
      );
      return;
    }

    const days = Math.max(1, Number(validDays) || 3);
    const validUntil = new Date(
      Date.now() + days * 24 * 60 * 60 * 1000,
    ).toISOString();

    setSubmitting(true);
    try {
      await apiClient.submitOffer(listing.id, {
        quantity: qtyNum,
        offeredPrice: Number(price),
        validUntil,
        note: note.trim() || undefined,
      });
      setNote('');
      setNotice(
        'Your offer has been submitted! Track the farmer response in your Buyer Dashboard.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit offer.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="skeleton-shimmer h-80 rounded-2xl lg:col-span-7" />
        <div className="skeleton-shimmer h-80 rounded-2xl lg:col-span-5" />
      </div>
    );
  }

  if (!listing) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-6">
        <h1 className="text-lg font-bold text-ink">Listing unavailable</h1>
        <p className="mt-1 text-sm text-red-700">
          {error || 'This crop listing could not be found.'}
        </p>
        <Link
          to="/marketplace"
          className="mt-4 inline-block rounded-lg bg-agri-800 px-4 py-2 text-xs font-semibold text-white"
        >
          ← Back to Marketplace
        </Link>
      </section>
    );
  }

  const primaryCropName =
    lang === 'ur' && listing.crop.nameUr
      ? listing.crop.nameUr
      : listing.crop.nameEn;
  const secondaryCropName =
    lang === 'ur' && listing.crop.nameUr
      ? listing.crop.nameEn
      : listing.crop.nameUr;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/marketplace"
          className="text-xs font-semibold text-agri-800 hover:underline"
        >
          {t('mktBackToMkt')}
        </Link>
        <Link
          to="/compare"
          className="text-xs font-semibold text-agri-800 hover:underline"
        >
          {t('ctaCompare')}
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-agri-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-agri-800">
                {listing.status}
              </span>
              <h1 className="mt-2 text-2xl font-bold text-ink">
                {primaryCropName}
                {secondaryCropName && (
                  <span className="ms-2 text-base font-medium text-agri-700">
                    ({secondaryCropName})
                  </span>
                )}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                {t('gradeLabel')} {listing.grade} &middot; {listing.location}{' '}
                &middot; {listing.viewCount} {t('mktViews')}
              </p>
            </div>

            <div className="text-start sm:text-end">
              <p className="text-xs uppercase tracking-wide text-ink-muted">
                {t('mktExpectedPrice')}
              </p>
              <p className="text-2xl font-bold tabular-nums text-agri-800">
                <span dir="ltr">
                  PKR {listing.expectedPrice.toLocaleString()}
                </span>
              </p>
              <p className="text-xs text-ink-muted">
                / {listing.unit.unitLabel}
              </p>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl bg-surface p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="block text-ink-muted">
                {t('mktAvailableQty')}
              </span>
              <strong className="mt-0.5 block text-base tabular-nums text-agri-800">
                <span dir="ltr">
                  {listing.availableQuantity} {listing.unit.unitCode}
                </span>
              </strong>
            </div>
            <div>
              <span className="block text-ink-muted">
                {t('mktTotalReserved')}
              </span>
              <strong className="mt-0.5 block text-base tabular-nums text-ink">
                <span dir="ltr">
                  {listing.quantity} / {listing.reservedQuantity}{' '}
                  {listing.unit.unitCode}
                </span>
              </strong>
            </div>
            <div>
              <span className="block text-ink-muted">
                {t('mktAvailabilityDate')}
              </span>
              <strong className="mt-0.5 block text-base text-ink">
                {listing.availableFrom || t('mktImmediate')}
              </strong>
            </div>
          </div>

          {listing.photoUrls && listing.photoUrls.length > 0 && (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-surface">
                <img
                  src={resolveUploadUrl(
                    listing.photoUrls[activePhotoIdx] ?? listing.photoUrls[0],
                  )}
                  alt={`${primaryCropName} produce sample`}
                  className="h-64 w-full object-cover"
                />
              </div>
              {listing.photoUrls.length > 1 && (
                <div className="flex gap-2">
                  {listing.photoUrls.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`overflow-hidden rounded-lg border-2 ${
                        idx === activePhotoIdx
                          ? 'border-agri-800'
                          : 'border-slate-200 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={resolveUploadUrl(url)}
                        alt={`Thumbnail ${idx + 1}`}
                        className="h-14 w-16 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {listing.description && (
            <div>
              <h2 className="text-sm font-semibold text-ink">
                {t('mktListingNotes')}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {listing.description}
              </p>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4">
            <h2 className="text-sm font-semibold text-ink">
              {t('mktSellerDetails')}
            </h2>
            <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-ink-muted">{t('roleFarmer')}</dt>
                <dd className="font-semibold text-ink">
                  {listing.farmer.name}
                  {listing.farmer.farmName
                    ? ` (${listing.farmer.farmName})`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">{t('mktVerification')}</dt>
                <dd className="font-semibold capitalize text-agri-700">
                  {listing.farmer.verificationStatus}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">{t('districtLabel')}</dt>
                <dd className="font-medium text-ink">
                  {listing.farmer.district || listing.location}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">{t('mktContactPhone')}</dt>
                <dd className="font-medium text-ink">
                  {listing.farmer.phone ? (
                    <span dir="ltr" className="inline-block">
                      {listing.farmer.phone}
                    </span>
                  ) : (
                    t('mktPhonePrivate')
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <TrustBadgePanel
            userId={listing.farmerId}
            reportTarget={{ targetType: 'listing', targetId: listing.id }}
          />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-ink">{t('mktSubmitOffer')}</h2>
          <p className="mt-1 text-xs text-ink-muted">{t('mktOfferDesc')}</p>

          {listing.status !== 'published' || listing.availableQuantity <= 0 ? (
            <div className="mt-4 rounded-xl bg-surface p-4 text-sm text-ink-muted">
              {listing.status} ({listing.availableQuantity}{' '}
              {listing.unit.unitCode} {t('mktAvailable')})
            </div>
          ) : user?.role === 'buyer' ? (
            <form
              onSubmit={(e) => void handleOfferSubmit(e)}
              className="mt-4 space-y-3"
            >
              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink">
                    {t('labelQuantity')} ({listing.unit.unitCode})
                  </label>
                  <input
                    type="number"
                    required
                    min="0.1"
                    max={listing.availableQuantity}
                    step="any"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">
                    PKR/{listing.unit.unitCode}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  {t('mktOfferValidDays')}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="30"
                  value={validDays}
                  onChange={(e) => setValidDays(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  {t('mktOfferNotePlaceholder')}
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t('mktOfferNotePlaceholder')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {Number(qty) > 0 && Number(price) > 0 && (
                <div className="rounded-lg bg-surface px-3.5 py-2.5 text-xs">
                  {t('mktTotalOfferValue')}:{' '}
                  <strong dir="ltr" className="inline-block text-agri-800">
                    PKR {(Number(qty) * Number(price)).toLocaleString()}
                  </strong>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
              >
                {submitting ? t('mktSubmitting') : t('mktSubmitBtn')}
              </button>
            </form>
          ) : !user ? (
            <div className="mt-4 space-y-3 rounded-xl bg-surface p-4 text-sm text-ink-muted">
              <p>{t('mktBuyerOnlyNote')}</p>
              <Link
                to="/login"
                className="inline-block rounded-lg bg-agri-800 px-4 py-2 text-xs font-semibold text-white"
              >
                {t('mktSignInBuyerFarmer')}
              </Link>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-surface p-4 text-sm text-ink-muted">
              {t('mktBuyerOnlyNote')}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
