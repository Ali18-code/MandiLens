import { Camera, CheckCircle2, Star, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { WhatsAppLogo } from '../../components/BrandIcons';
import { useToast } from '../../components/ToastContext';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  apiClient,
  resolveUploadUrl,
  type BuyerSummaryResponse,
  type Crop,
  type CropListing,
  type ListingStatus,
  type MarketPriceObservation,
  type OfferItem,
  type OfferStatus,
} from '../../services/apiClient';
import type { SavedBuyerSearch } from '../../pages/MarketplacePage';

function OfferReviewInline({ offerId, lang }: { offerId: number; lang: 'en' | 'ur' }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-agri-100 px-2.5 py-1 text-xs font-semibold text-agri-800">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>{lang === 'ur' ? 'تبصرہ محفوظ ہو گیا' : 'Review Submitted'}</span>
      </span>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-md border border-gold-500/40 bg-gold-100 px-3 py-1.5 text-xs font-semibold text-gold-600 hover:bg-gold-500/20"
      >
        <Star className="h-3.5 w-3.5 fill-current" />
        <span>{lang === 'ur' ? 'تصدیق شدہ تبصرہ لکھیں' : 'Leave Verified Review'}</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await apiClient.createReview({
            offerId,
            rating,
            comment: comment.trim() || undefined,
          });
          setDone(true);
          showToast(
            lang === 'ur'
              ? 'آپ کا تصدیق شدہ تبصرہ محفوظ ہو گیا۔'
              : 'Verified review submitted & Trust Score updated.',
            'success',
          );
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Unable to submit review.',
            'error',
          );
        } finally {
          setBusy(false);
        }
      }}
      className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
    >
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            aria-label={`${star} stars`}
            onClick={() => setRating(star)}
            className="p-0.5 text-gold-600"
          >
            <Star
              className={`h-4 w-4 ${star <= rating ? 'fill-current' : 'opacity-30'}`}
            />
          </button>
        ))}
      </div>
      <input
        type="text"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={
          lang === 'ur'
            ? 'اپنا تجربہ لکھیں (اختیاری)...'
            : 'Brief review comment (optional)...'
        }
        className="min-w-44 flex-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-agri-800 px-3 py-1 text-xs font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
      >
        {busy ? '...' : lang === 'ur' ? 'محفوظ کریں' : 'Submit'}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-ink-muted"
      >
        {lang === 'ur' ? 'بند' : 'Cancel'}
      </button>
    </form>
  );
}

function offerStatusClass(status: OfferStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-100 text-emerald-800';
    case 'accepted':
      return 'bg-agri-100 text-agri-800';
    case 'submitted':
      return 'bg-gold-100 text-gold-600';
    case 'countered':
      return 'bg-sky-100 text-sky-800';
    case 'rejected':
      return 'bg-red-100 text-red-700';
    case 'withdrawn':
    case 'expired':
      return 'bg-slate-200 text-ink-muted';
  }
}

function listingStatusClass(status: ListingStatus): string {
  switch (status) {
    case 'published':
      return 'bg-agri-100 text-agri-800';
    case 'draft':
      return 'bg-gold-100 text-gold-600';
    case 'paused':
      return 'bg-amber-100 text-amber-800';
    case 'closed':
      return 'bg-slate-200 text-ink-muted';
  }
}

export function FarmerMarketplacePanel() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { lang, t } = useI18n();
  const [tab, setTab] = useState<'listings' | 'offers'>('listings');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [listings, setListings] = useState<CropListing[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create listing form
  const [cropId, setCropId] = useState<number | ''>('');
  const [unitId, setUnitId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState('');
  const [grade, setGrade] = useState('A');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [location, setLocation] = useState(
    user?.farmerProfile?.district || 'Faisalabad',
  );
  const [availableFrom, setAvailableFrom] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [initialStatus, setInitialStatus] = useState<'published' | 'draft'>(
    'published',
  );

  // Counter-offer inline inputs per offerId
  const [counterDrafts, setCounterDrafts] = useState<
    Record<number, { price: string; qty: string; note: string; open: boolean }>
  >({});

  // Inline edit listing state
  const [editingListingId, setEditingListingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPhotoUrls, setEditPhotoUrls] = useState<string[]>([]);
  const [uploadingEditPhoto, setUploadingEditPhoto] = useState(false);

  // Recent verified prices snapshot (Blueprint Section 6.2 Farmer Overview)
  const [recentPrices, setRecentPrices] = useState<MarketPriceObservation[]>(
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cropsData, listingsData, offersData, pricesData] =
        await Promise.all([
          apiClient.getCrops(),
          apiClient.getMyListings(),
          apiClient.getMyOffers(),
          apiClient
            .getMarketPrices({ status: 'verified', latestOnly: true })
            .catch(() => []),
        ]);
      setCrops(cropsData);
      setListings(listingsData);
      setOffers(offersData);
      setRecentPrices(pricesData.slice(0, 6));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load marketplace data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedCrop = crops.find((c) => c.id === Number(cropId));

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (photoUrls.length >= 3) {
      setError(
        lang === 'ur'
          ? 'زیادہ سے زیادہ 3 تصاویر اپلوڈ کی جا سکتی ہیں۔'
          : 'You can attach up to 3 photos per listing.',
      );
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError(
        lang === 'ur'
          ? 'تصویر کا سائز 3 MB سے کم ہونا چاہیے۔'
          : 'Image must be smaller than 3 MB.',
      );
      return;
    }

    setUploadingPhoto(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const res = await apiClient.uploadListingPhoto(dataUrl);
      setPhotoUrls((prev) => [...prev, res.url].slice(0, 3));
      showToast(
        lang === 'ur' ? 'تصویر اپلوڈ ہو گئی' : 'Produce photo uploaded',
        'success',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateListing = async (e: FormEvent) => {
    e.preventDefault();
    if (!cropId || !unitId) return;
    setError(null);
    setNotice(null);
    try {
      await apiClient.createListing({
        cropId: Number(cropId),
        unitId: Number(unitId),
        quantity: Number(quantity),
        grade: grade.trim(),
        expectedPrice: Number(expectedPrice),
        location: location.trim(),
        availableFrom: availableFrom || undefined,
        description: description.trim() || undefined,
        photoUrls: photoUrls.length > 0 ? photoUrls : undefined,
        status: initialStatus,
      });
      setQuantity('');
      setExpectedPrice('');
      setDescription('');
      setPhotoUrls([]);
      const okMsg =
        lang === 'ur'
          ? 'فصل کی فہرست کامیابی سے شامل ہو گئی۔'
          : 'Crop listing created successfully.';
      setNotice(okMsg);
      showToast(okMsg, 'success');
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create listing.',
      );
    }
  };

  const handleListingStatus = async (id: number, status: ListingStatus) => {
    setError(null);
    setNotice(null);
    try {
      await apiClient.updateListingStatus(id, status);
      setNotice(`Listing #${id} updated to ${status}.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update listing status.',
      );
    }
  };

  const startEditListing = (item: CropListing) => {
    setEditingListingId(item.id);
    setEditPrice(String(item.expectedPrice));
    setEditQty(String(item.quantity));
    setEditLocation(item.location);
    setEditDesc(item.description ?? '');
    setEditPhotoUrls(item.photoUrls ? [...item.photoUrls] : []);
    setError(null);
    setNotice(null);
  };

  const handleEditPhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (editPhotoUrls.length >= 3) {
      setError(
        lang === 'ur'
          ? 'زیادہ سے زیادہ 3 تصاویر اپلوڈ کی جا سکتی ہیں۔'
          : 'You can attach up to 3 photos per listing.',
      );
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Image must be smaller than 3 MB.');
      return;
    }
    setUploadingEditPhoto(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const res = await apiClient.uploadListingPhoto(dataUrl);
      setEditPhotoUrls((prev) => [...prev, res.url].slice(0, 3));
      showToast(
        lang === 'ur' ? 'تصویر شامل ہو گئی' : 'Photo added',
        'success',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingEditPhoto(false);
    }
  };

  const handleSaveEditListing = async (e: FormEvent, id: number) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiClient.updateListing(id, {
        expectedPrice: Number(editPrice),
        quantity: Number(editQty),
        location: editLocation.trim(),
        description: editDesc.trim(),
        photoUrls: editPhotoUrls,
      });
      setEditingListingId(null);
      setNotice(`Listing #${id} updated successfully.`);
      showToast(
        lang === 'ur' ? 'فہرست اپڈیٹ ہو گئی' : `Listing #${id} updated`,
        'success',
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update listing.',
      );
    }
  };

  const handleOfferResponse = async (
    offerId: number,
    action: 'accept' | 'reject' | 'counter' | 'complete',
  ) => {
    setError(null);
    setNotice(null);
    const draft = counterDrafts[offerId];
    try {
      await apiClient.respondToOffer(offerId, {
        action,
        counterPrice:
          action === 'counter' && draft?.price
            ? Number(draft.price)
            : undefined,
        counterQuantity:
          action === 'counter' && draft?.qty ? Number(draft.qty) : undefined,
        note: draft?.note?.trim() || undefined,
      });
      setCounterDrafts((prev) => {
        const copy = { ...prev };
        delete copy[offerId];
        return copy;
      });
      setNotice(
        action === 'accept'
          ? `Offer #${offerId} accepted and listing quantity reserved atomically.`
          : `Offer #${offerId} updated (${action}).`,
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to respond to offer.',
      );
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('listings')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === 'listings'
                ? 'bg-agri-800 text-white'
                : 'bg-slate-100 text-ink-muted hover:text-ink'
            }`}
          >
            {t('dashMyListings')} ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('offers')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === 'offers'
                ? 'bg-agri-800 text-white'
                : 'bg-slate-100 text-ink-muted hover:text-ink'
            }`}
          >
            {t('dashOffersReceived')} ({offers.length})
          </button>
        </div>
        <Link
          to="/marketplace"
          className="text-xs font-semibold text-agri-800 hover:underline"
        >
          {t('navMarketplace')} →
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
          {notice}
        </div>
      )}

      {tab === 'listings' ? (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateListing(e)}
            className="grid gap-3 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <h2 className="text-base font-semibold text-ink sm:col-span-2 lg:col-span-4">
              {lang === 'ur' ? 'نئی فصل کی فہرست بنائیں' : 'Create Crop Listing'}
            </h2>
            <select
              required
              value={cropId}
              onChange={(e) => {
                setCropId(e.target.value ? Number(e.target.value) : '');
                setUnitId('');
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">{lang === 'ur' ? 'فصل منتخب کریں...' : 'Select crop...'}</option>
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'ur' && c.nameUr ? `${c.nameUr} (${c.nameEn})` : c.nameEn}
                </option>
              ))}
            </select>

            <select
              required
              disabled={!selectedCrop}
              value={unitId}
              onChange={(e) =>
                setUnitId(e.target.value ? Number(e.target.value) : '')
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="">{lang === 'ur' ? 'اکائی منتخب کریں...' : 'Select unit...'}</option>
              {selectedCrop?.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.unitLabel}
                </option>
              ))}
            </select>

            <input
              type="number"
              required
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={lang === 'ur' ? 'مقدار (مثلاً 100)' : 'Quantity (e.g. 100)'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />

            <input
              type="number"
              required
              min="1"
              step="any"
              value={expectedPrice}
              onChange={(e) => setExpectedPrice(e.target.value)}
              placeholder={lang === 'ur' ? 'متوقع روپے فی اکائی' : 'Expected PKR / unit'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />

            <input
              type="text"
              required
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder={lang === 'ur' ? 'گریڈ (A, B, Super)' : 'Grade (A, B, Super)'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />

            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={lang === 'ur' ? 'مقام (فیصل آباد، ملتان...)' : 'Location (Faisalabad, Multan...)'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />

            <input
              type="date"
              value={availableFrom}
              onChange={(e) => setAvailableFrom(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />

            <select
              value={initialStatus}
              onChange={(e) =>
                setInitialStatus(e.target.value as 'published' | 'draft')
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="published">
                {lang === 'ur' ? 'فوراً شائع کریں' : 'Publish Immediately'}
              </option>
              <option value="draft">
                {lang === 'ur' ? 'ڈرافٹ کے طور پر محفوظ کریں' : 'Save as Draft'}
              </option>
            </select>

            <div className="space-y-2 sm:col-span-2 lg:col-span-4">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-agri-700/40 bg-white px-3 py-1.5 text-xs font-semibold text-agri-800 hover:bg-agri-100/60">
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {uploadingPhoto
                      ? lang === 'ur'
                        ? 'اپلوڈ ہو رہا ہے...'
                        : 'Uploading...'
                      : lang === 'ur'
                        ? `فصل کی تصاویر (${photoUrls.length}/3)`
                        : `Add Produce Photos (${photoUrls.length}/3)`}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto || photoUrls.length >= 3}
                    onChange={(e) => void handlePhotoSelect(e)}
                    className="hidden"
                  />
                </label>
                {photoUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200"
                  >
                    <img
                      src={resolveUploadUrl(url)}
                      alt={`Produce preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoUrls((prev) => prev.filter((u) => u !== url))
                      }
                      aria-label="Remove photo"
                      className="absolute end-0 top-0 rounded-bl bg-black/70 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    lang === 'ur'
                      ? 'اختیاری تفصیل (معیار، نمی یا پک اپ وقت)...'
                      : 'Optional quality/pickup details...'
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="btn-3d rounded-lg bg-agri-800 px-5 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                >
                  {lang === 'ur' ? 'فہرست لگائیں' : 'Create Listing'}
                </button>
              </div>
            </div>
          </form>

          {loading ? (
            <p className="text-sm text-ink-muted">Loading your listings...</p>
          ) : listings.length === 0 ? (
            <p className="text-sm text-ink-muted">
              You have not created any crop listings yet.
            </p>
          ) : (
            <div className="space-y-3">
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/marketplace/${item.id}`}
                          className="font-bold text-ink hover:text-agri-700 hover:underline"
                        >
                          #{item.id} &middot; {item.crop.nameEn} (Grade{' '}
                          {item.grade})
                        </Link>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${listingStatusClass(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        Available:{' '}
                        <strong className="text-ink">
                          {item.availableQuantity} / {item.quantity}{' '}
                          {item.unit.unitCode}
                        </strong>{' '}
                        (Reserved: {item.reservedQuantity}) &middot; Expected:{' '}
                        <strong className="text-agri-800">
                          PKR {item.expectedPrice.toLocaleString()}/
                          {item.unit.unitCode}
                        </strong>{' '}
                        &middot; {item.location} &middot; Views:{' '}
                        {item.viewCount} &middot; Offers: {item.offerCount ?? 0}
                      </p>
                    </div>

                      <div className="flex flex-wrap gap-2">
                        {item.status !== 'closed' && (
                          <button
                            type="button"
                            onClick={() =>
                              editingListingId === item.id
                                ? setEditingListingId(null)
                                : startEditListing(item)
                            }
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50"
                          >
                            {editingListingId === item.id
                              ? lang === 'ur'
                                ? 'منسوخ کریں'
                                : 'Cancel'
                              : lang === 'ur'
                                ? 'ترمیم'
                                : 'Edit'}
                          </button>
                        )}
                        {item.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleListingStatus(item.id, 'published')
                            }
                            className="rounded-md bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            {lang === 'ur' ? 'شائع کریں' : 'Publish'}
                          </button>
                        )}
                        {item.status === 'published' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleListingStatus(item.id, 'paused')
                            }
                            className="rounded-md bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900"
                          >
                            {lang === 'ur' ? 'موقوف کریں' : 'Pause'}
                          </button>
                        )}
                        {item.status === 'paused' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleListingStatus(item.id, 'published')
                            }
                            className="rounded-md bg-agri-100 px-3 py-1.5 text-xs font-semibold text-agri-800"
                          >
                            {lang === 'ur' ? 'بحال کریں' : 'Resume'}
                          </button>
                        )}
                        {item.status !== 'closed' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleListingStatus(item.id, 'closed')
                            }
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-red-50 hover:text-red-700"
                          >
                            {lang === 'ur' ? 'بند کریں' : 'Close'}
                          </button>
                        )}
                      </div>
                    </div>

                    {editingListingId === item.id && (
                      <form
                        onSubmit={(e) => void handleSaveEditListing(e, item.id)}
                        className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-5"
                      >
                        <input
                          type="number"
                          required
                          min={item.reservedQuantity || 0.1}
                          step="any"
                          value={editQty}
                          onChange={(e) => setEditQty(e.target.value)}
                          placeholder={lang === 'ur' ? 'کل مقدار' : 'Total quantity'}
                          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          required
                          min="1"
                          step="any"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder={lang === 'ur' ? 'متوقع قیمت (روپے)' : 'Expected PKR'}
                          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          placeholder={lang === 'ur' ? 'مقام' : 'Location'}
                          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          placeholder={lang === 'ur' ? 'تفصیل' : 'Description'}
                          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-md bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          {lang === 'ur' ? 'تبدیلیاں محفوظ کریں' : 'Save Changes'}
                        </button>
                        <div className="flex flex-wrap items-center gap-2 pt-1 sm:col-span-2 lg:col-span-5">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-agri-700/40 bg-surface px-2.5 py-1 text-xs font-semibold text-agri-800 hover:bg-agri-100/60">
                            <Camera className="h-3.5 w-3.5" />
                            <span>
                              {uploadingEditPhoto
                                ? lang === 'ur'
                                  ? 'اپلوڈ ہو رہا ہے...'
                                  : 'Uploading...'
                                : lang === 'ur'
                                  ? `تصاویر (${editPhotoUrls.length}/3)`
                                  : `Photos (${editPhotoUrls.length}/3)`}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={uploadingEditPhoto || editPhotoUrls.length >= 3}
                              onChange={(e) => void handleEditPhotoSelect(e)}
                              className="hidden"
                            />
                          </label>
                          {editPhotoUrls.map((url, idx) => (
                            <div
                              key={url}
                              className="relative h-11 w-11 overflow-hidden rounded-lg border border-slate-200"
                            >
                              <img
                                src={resolveUploadUrl(url)}
                                alt={`Edit produce preview ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditPhotoUrls((prev) =>
                                    prev.filter((u) => u !== url),
                                  )
                                }
                                aria-label="Remove photo"
                                className="absolute end-0 top-0 rounded-bl bg-black/70 p-0.5 text-white"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </form>
                    )}
                </div>
              ))}
            </div>
          )}

          {recentPrices.length > 0 && (
            <div className="border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ink">
                  {lang === 'ur'
                    ? 'حالیہ تصدیق شدہ منڈی ریٹس'
                    : 'Recent Verified Market Prices Snapshot'}
                </h3>
                <Link
                  to="/compare"
                  className="text-xs font-semibold text-agri-800 hover:underline"
                >
                  {lang === 'ur' ? 'منافع کیلکولیٹر کھولیں ←' : 'Open Profit Calculator →'}
                </Link>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {recentPrices.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-slate-200 bg-surface p-3 text-xs"
                  >
                    <p className="font-semibold text-ink">
                      {p.crop.nameEn} &middot; {p.mandi.city}
                    </p>
                    <p className="mt-0.5 font-bold text-agri-800">
                      PKR {p.price.toLocaleString()} / {p.unit.unitCode}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {lang === 'ur' ? 'تاریخ' : 'Observed'} {p.observedAt.slice(0, 10)} &middot; {p.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {loading ? (
            <p className="text-sm text-ink-muted">
              {lang === 'ur' ? 'پیشکشیں لوڈ ہو رہی ہیں...' : 'Loading offers...'}
            </p>
          ) : offers.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {lang === 'ur'
                ? 'ابھی تک کوئی خریدار پیشکش موصول نہیں ہوئی۔'
                : 'No buyer offers received yet.'}
            </p>
          ) : (
            offers.map((offer) => {
              const canRespond =
                (offer.status === 'submitted' ||
                  offer.status === 'countered') &&
                offer.lastActionById !== user?.id;
              const draft = counterDrafts[offer.id];

              return (
                <div
                  key={offer.id}
                  className="rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-ink">
                          {lang === 'ur' ? `پیشکش #${offer.id}` : `Offer #${offer.id}`} &mdash; {offer.listing.cropNameEn}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${offerStatusClass(offer.status)}`}
                        >
                          {offer.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {lang === 'ur' ? 'خریدار:' : 'Buyer:'}{' '}
                        <strong className="text-ink">{offer.buyer.name}</strong>
                        {offer.buyer.businessName
                          ? ` (${offer.buyer.businessName})`
                          : ''}{' '}
                        &middot;{' '}
                        <span className="capitalize">
                          {offer.buyer.verificationStatus}
                        </span>
                        {offer.buyer.phone ? ` · ${offer.buyer.phone}` : ''}
                      </p>
                    </div>
                    <div className="text-start sm:text-end">
                      <p className="text-base font-bold tabular-nums text-agri-800">
                        <span dir="ltr">
                          PKR {offer.offeredPrice.toLocaleString()} /{' '}
                          {offer.listing.unitCode}
                        </span>
                      </p>
                      <p className="text-xs text-ink-muted">
                        {lang === 'ur' ? 'مقدار:' : 'Qty:'} {offer.quantity} {offer.listing.unitCode} &middot;{' '}
                        {lang === 'ur' ? 'کل:' : 'Total:'} PKR {offer.totalValue.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {offer.note && (
                    <p className="mt-2 text-xs text-ink-muted">
                      {lang === 'ur' ? 'نوٹ:' : 'Note:'} {offer.note}
                    </p>
                  )}

                  {canRespond && (
                    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleOfferResponse(offer.id, 'accept')
                          }
                          className="rounded-md bg-agri-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          {lang === 'ur'
                            ? 'قبول کریں اور مقدار محفوظ کریں'
                            : 'Accept & Reserve Qty'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCounterDrafts((prev) => ({
                              ...prev,
                              [offer.id]: {
                                price: String(offer.offeredPrice),
                                qty: String(offer.quantity),
                                note: '',
                                open: !prev[offer.id]?.open,
                              },
                            }))
                          }
                          className="rounded-md bg-sky-100 px-3.5 py-1.5 text-xs font-semibold text-sky-900"
                        >
                          {lang === 'ur' ? 'جوابی پیشکش' : 'Counter'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleOfferResponse(offer.id, 'reject')
                          }
                          className="rounded-md bg-red-100 px-3.5 py-1.5 text-xs font-semibold text-red-700"
                        >
                          {lang === 'ur' ? 'مسترد کریں' : 'Reject'}
                        </button>
                      </div>

                      {draft?.open && (
                        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3">
                          <input
                            type="number"
                            min="1"
                            step="any"
                            value={draft.price}
                            onChange={(e) =>
                              setCounterDrafts((prev) => ({
                                ...prev,
                                [offer.id]: { ...draft, price: e.target.value },
                              }))
                            }
                            placeholder="Counter PKR"
                            className="w-28 rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                          />
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={draft.qty}
                            onChange={(e) =>
                              setCounterDrafts((prev) => ({
                                ...prev,
                                [offer.id]: { ...draft, qty: e.target.value },
                              }))
                            }
                            placeholder="Qty"
                            className="w-24 rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                          />
                          <input
                            type="text"
                            value={draft.note}
                            onChange={(e) =>
                              setCounterDrafts((prev) => ({
                                ...prev,
                                [offer.id]: { ...draft, note: e.target.value },
                              }))
                            }
                            placeholder="Counter note..."
                            className="min-w-40 flex-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void handleOfferResponse(offer.id, 'counter')
                            }
                            className="rounded-md bg-agri-800 px-3 py-1 text-xs font-semibold text-white"
                          >
                            Send Counter
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {(offer.status === 'accepted' || offer.status === 'completed') && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                      {offer.status === 'accepted' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleOfferResponse(offer.id, 'complete')
                            }
                            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              {lang === 'ur'
                                ? 'سودا مکمل نشان زد کریں'
                                : 'Mark Deal Completed'}
                            </span>
                          </button>
                          <a
                            href={`https://wa.me/${
                              offer.buyer.phone
                                ? offer.buyer.phone.replace(/[^0-9]/g, '').replace(/^0/, '92')
                                : ''
                            }?text=${encodeURIComponent(
                              lang === 'ur'
                                ? `السلام علیکم ${offer.buyer.name}، منڈی لینز پر آفر #${offer.id} منظور ہو گئی ہے: ${offer.listing.cropNameEn} (${offer.quantity} ${offer.listing.unitCode}) @ PKR ${offer.offeredPrice.toLocaleString()} — کل PKR ${offer.totalValue.toLocaleString()}۔`
                                : `Salam ${offer.buyer.name}, Offer #${offer.id} on MandiLens is accepted: ${offer.listing.cropNameEn} (${offer.quantity} ${offer.listing.unitCode}) at PKR ${offer.offeredPrice.toLocaleString()} (Total PKR ${offer.totalValue.toLocaleString()}). Let's coordinate pickup.`,
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-agri-700"
                          >
                            <WhatsAppLogo className="h-3.5 w-3.5" />
                            <span>{t('whatsappOfferBtn')}</span>
                          </a>
                        </>
                      )}
                      {offer.status === 'completed' && (
                        <OfferReviewInline offerId={offer.id} lang={lang} />
                      )}
                    </div>
                  )}

                  {offer.events.length > 0 && (
                    <details className="mt-3 text-xs text-ink-muted">
                      <summary className="cursor-pointer font-medium text-ink">
                        Offer History ({offer.events.length} events)
                      </summary>
                      <ul className="mt-1.5 space-y-1">
                        {offer.events.map((ev) => (
                          <li key={ev.id}>
                            {new Date(ev.createdAt).toLocaleString()} &middot;{' '}
                            <strong>{ev.actor.name}</strong>:{' '}
                            {ev.oldStatus ? `${ev.oldStatus} → ` : ''}
                            <span className="font-semibold capitalize">
                              {ev.newStatus}
                            </span>
                            {ev.offeredPrice
                              ? ` (PKR ${ev.offeredPrice.toLocaleString()} × ${ev.quantity})`
                              : ''}
                            {ev.note ? ` — "${ev.note}"` : ''}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}

export function BuyerMarketplacePanel() {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [buyerSummary, setBuyerSummary] = useState<BuyerSummaryResponse | null>(
    null,
  );
  const [recentListings, setRecentListings] = useState<CropListing[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedBuyerSearch[]>(() => {
    try {
      const raw = localStorage.getItem('mandilens_buyer_saved_searches');
      return raw ? (JSON.parse(raw) as SavedBuyerSearch[]) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [offersData, listingsData, dbSaved, summaryData] =
        await Promise.all([
          apiClient.getMyOffers(),
          apiClient.getListings().catch(() => []),
          apiClient.getSavedItems('buyer_search').catch(() => []),
          apiClient.getBuyerSummary().catch(() => null),
        ]);
      setOffers(offersData);
      setRecentListings(listingsData.slice(0, 4));
      setBuyerSummary(summaryData);
      if (dbSaved.length > 0) {
        setSavedSearches(
          dbSaved.map((r) => ({
            ...(r.payload as unknown as SavedBuyerSearch),
            id: `db-${r.id}`,
          })),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load offers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  const removeSavedSearch = async (id: string) => {
    if (id.startsWith('db-')) {
      const dbId = Number(id.slice(3));
      if (Number.isFinite(dbId)) {
        await apiClient.deleteSavedItem(dbId).catch(() => {});
      }
    }
    const next = savedSearches.filter((s) => s.id !== id);
    setSavedSearches(next);
    localStorage.setItem('mandilens_buyer_saved_searches', JSON.stringify(next));
  };

  const buildSearchLink = (s: SavedBuyerSearch) => {
    const qs = new URLSearchParams();
    if (s.cropId) qs.set('cropId', s.cropId);
    if (s.location) qs.set('location', s.location);
    if (s.grade) qs.set('grade', s.grade);
    if (s.minQuantity) qs.set('minQuantity', s.minQuantity);
    if (s.maxPrice) qs.set('maxPrice', s.maxPrice);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return `/marketplace${suffix}`;
  };

  const activeOffersCount = offers.filter(
    (o) => o.status === 'submitted' || o.status === 'countered',
  ).length;
  const acceptedOffersCount = offers.filter(
    (o) => o.status === 'accepted',
  ).length;

  const handleAction = async (
    offerId: number,
    action: 'accept' | 'reject' | 'withdraw' | 'complete',
  ) => {
    setError(null);
    setNotice(null);
    try {
      await apiClient.respondToOffer(offerId, { action });
      setNotice(`Offer #${offerId} updated (${action}).`);
      await loadOffers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update offer.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-ink-muted">
            {lang === 'ur' ? 'فعال پیشکشیں' : 'Active Offers'}
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">{activeOffersCount}</p>
          <p className="text-xs text-ink-muted">
            {lang === 'ur' ? 'جمع شدہ یا جوابی' : 'Submitted or countered'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-ink-muted">
            {lang === 'ur' ? 'قبول شدہ پیشکشیں' : 'Accepted Offers'}
          </p>
          <p className="mt-1 text-2xl font-bold text-agri-800">
            {acceptedOffersCount}
          </p>
          <p className="text-xs text-agri-700">
            {lang === 'ur' ? 'مقدار محفوظ ہو چکی' : 'Quantity reserved'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-ink-muted">
            {lang === 'ur' ? 'محفوظ تلاشیں' : 'Saved Searches'}
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {savedSearches.length}
          </p>
          <p className="text-xs text-ink-muted">
            {lang === 'ur' ? 'فوری مارکیٹ پلیس فلٹرز' : 'Quick marketplace filters'}
          </p>
        </div>
      </section>

      {buyerSummary &&
        (buyerSummary.cropPurchases.length > 0 ||
          buyerSummary.topSuppliers.length > 0) && (
          <section className="grid gap-4 md:grid-cols-2">
            {buyerSummary.cropPurchases.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-ink">
                    {lang === 'ur'
                      ? 'فصل کے لحاظ سے خریداری تاریخ'
                      : 'Purchase History by Crop'}
                  </h2>
                  <span
                    dir="ltr"
                    className="text-xs font-bold tabular-nums text-agri-800"
                  >
                    PKR {buyerSummary.totalSpendPkr.toLocaleString()}
                  </span>
                </div>
                <ul className="mt-3 space-y-1.5 text-xs">
                  {buyerSummary.cropPurchases.map((cp) => (
                    <li
                      key={`${cp.cropName}-${cp.unitCode}`}
                      className="flex items-center justify-between rounded-lg bg-surface px-3 py-2"
                    >
                      <span className="font-semibold text-ink">
                        {cp.cropName} ({cp.totalQty} {cp.unitCode})
                      </span>
                      <span
                        dir="ltr"
                        className="font-bold tabular-nums text-agri-800"
                      >
                        avg PKR {cp.avgPricePerUnit.toLocaleString()}/{cp.unitCode}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {buyerSummary.topSuppliers.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-bold text-ink">
                  {lang === 'ur' ? 'نمایاں سپلائرز' : 'Top Farmer Suppliers'}
                </h2>
                <ul className="mt-3 space-y-1.5 text-xs">
                  {buyerSummary.topSuppliers.map((sup) => (
                    <li
                      key={sup.farmerName}
                      className="flex items-center justify-between rounded-lg bg-surface px-3 py-2"
                    >
                      <span className="font-semibold text-ink">
                        {sup.farmerName} ({sup.deals}{' '}
                        {lang === 'ur' ? 'سودے' : 'deals'})
                      </span>
                      <span
                        dir="ltr"
                        className="font-bold tabular-nums text-agri-800"
                      >
                        PKR {sup.totalSpendPkr.toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

      {savedSearches.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-ink">
            {lang === 'ur' ? 'محفوظ فصل تلاشیں' : 'Saved Produce Searches'}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {savedSearches.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-surface px-3 py-1 text-xs"
              >
                <Link
                  to={buildSearchLink(s)}
                  className="font-semibold text-agri-800 hover:underline"
                >
                  {s.label}
                </Link>
                <button
                  type="button"
                  aria-label={`Remove saved search ${s.label}`}
                  onClick={() => void removeSavedSearch(s.id)}
                  className="text-ink-muted hover:text-red-700"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {recentListings.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">
              {lang === 'ur'
                ? 'کسانوں کی حالیہ شائع شدہ فہرستیں'
                : 'Recent Published Farmer Listings'}
            </h2>
            <Link
              to="/marketplace"
              className="text-xs font-semibold text-agri-800 hover:underline"
            >
              {lang === 'ur' ? 'سب دیکھیں ←' : 'Browse all →'}
            </Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {recentListings.map((l) => (
              <Link
                key={l.id}
                to={`/marketplace/${l.id}`}
                className="rounded-xl border border-slate-200 bg-surface p-3 text-xs transition-colors hover:border-agri-700"
              >
                <p className="font-bold text-ink">
                  {l.crop.nameEn} ({lang === 'ur' ? 'گریڈ' : 'Grade'} {l.grade}) &middot; {l.location}
                </p>
                <p className="mt-0.5 text-agri-800 font-semibold">
                  PKR {l.expectedPrice.toLocaleString()}/{l.unit.unitCode} &middot;{' '}
                  {l.availableQuantity} {l.unit.unitCode} {lang === 'ur' ? 'دستیاب' : 'available'}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            {lang === 'ur'
              ? `میری جمع شدہ پیشکشیں (${offers.length})`
              : `My Submitted Offers (${offers.length})`}
          </h2>
          <p className="text-sm text-ink-muted">
            {lang === 'ur'
              ? 'کسان کے جوابات دیکھیں، زیر التوا پیشکش واپس لیں یا جوابی پیشکش قبول کریں۔'
              : 'Track farmer responses, withdraw pending offers, or accept farmer counter-offers.'}
          </p>
        </div>
        <Link
          to="/marketplace"
          className="rounded-lg bg-agri-800 px-4 py-2 text-xs font-semibold text-white hover:bg-agri-700"
        >
          {lang === 'ur' ? 'فصلوں کی فہرستیں دیکھیں' : 'Find Produce Listings'}
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
          {notice}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-ink-muted">
          {lang === 'ur' ? 'آپ کی پیشکشیں لوڈ ہو رہی ہیں...' : 'Loading your offers...'}
        </p>
      ) : offers.length === 0 ? (
        <p className="text-sm text-ink-muted">
          {lang === 'ur' ? (
            <>
              آپ نے ابھی تک کوئی پیشکش جمع نہیں کرائی۔ دستیاب فصلیں دیکھنے کے لیے{' '}
              <Link to="/marketplace" className="font-semibold text-agri-800 underline">
                {t('navMarketplace')}
              </Link>{' '}
              دیکھیں۔
            </>
          ) : (
            <>
              You haven&apos;t submitted any offers yet. Visit the{' '}
              <Link to="/marketplace" className="font-semibold text-agri-800 underline">
                Marketplace
              </Link>{' '}
              to browse available produce.
            </>
          )}
        </p>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => {
            const farmerCountered =
              offer.status === 'countered' && offer.lastActionById !== user?.id;
            const canWithdraw =
              offer.status === 'submitted' || offer.status === 'countered';

            return (
              <div
                key={offer.id}
                className="rounded-xl border border-slate-200 bg-surface p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">
                        {lang === 'ur' ? `پیشکش #${offer.id}` : `Offer #${offer.id}`} &mdash; {offer.listing.cropNameEn}{' '}
                        ({lang === 'ur' ? 'گریڈ' : 'Grade'} {offer.listing.grade})
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${offerStatusClass(offer.status)}`}
                      >
                        {offer.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {lang === 'ur' ? 'فروخت کنندہ:' : 'Seller:'} {offer.listing.farmerName} &middot;{' '}
                      {offer.listing.location} &middot; {lang === 'ur' ? 'مؤثر تا:' : 'Valid until:'}{' '}
                      {new Date(offer.validUntil).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="text-start sm:text-end">
                    <p className="text-base font-bold tabular-nums text-agri-800">
                      <span dir="ltr">
                        PKR {offer.offeredPrice.toLocaleString()} /{' '}
                        {offer.listing.unitCode}
                      </span>
                    </p>
                    <p className="text-xs text-ink-muted">
                      {lang === 'ur' ? 'مقدار:' : 'Qty:'} {offer.quantity} {offer.listing.unitCode} &middot;{' '}
                      {lang === 'ur' ? 'کل:' : 'Total:'} PKR {offer.totalValue.toLocaleString()}
                    </p>
                  </div>
                </div>

                {(farmerCountered || canWithdraw) && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                    {farmerCountered && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleAction(offer.id, 'accept')}
                          className="rounded-md bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          {lang === 'ur' ? 'جوابی پیشکش قبول کریں' : 'Accept Counter-Offer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAction(offer.id, 'reject')}
                          className="rounded-md bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          {lang === 'ur' ? 'مسترد کریں' : 'Reject Counter'}
                        </button>
                      </>
                    )}
                    {canWithdraw && (
                      <button
                        type="button"
                        onClick={() => void handleAction(offer.id, 'withdraw')}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50"
                      >
                        {lang === 'ur' ? 'پیشکش واپس لیں' : 'Withdraw Offer'}
                      </button>
                    )}
                  </div>
                )}

                {(offer.status === 'accepted' || offer.status === 'completed') && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                    {offer.status === 'accepted' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleAction(offer.id, 'complete')}
                          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {lang === 'ur'
                              ? 'سودا مکمل نشان زد کریں'
                              : 'Mark Deal Completed'}
                          </span>
                        </button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            lang === 'ur'
                              ? `السلام علیکم ${offer.listing.farmerName}، منڈی لینز پر ہماری منظور شدہ آفر #${offer.id} (${offer.listing.cropNameEn}، ${offer.quantity} ${offer.listing.unitCode} @ PKR ${offer.offeredPrice.toLocaleString()}) کی ترسیل طے کرنی ہے۔`
                              : `Salam ${offer.listing.farmerName}, coordinating pickup for our accepted MandiLens Offer #${offer.id}: ${offer.listing.cropNameEn} (${offer.quantity} ${offer.listing.unitCode}) at PKR ${offer.offeredPrice.toLocaleString()} (Total PKR ${offer.totalValue.toLocaleString()}).`,
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md bg-agri-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-agri-700"
                        >
                          <WhatsAppLogo className="h-3.5 w-3.5" />
                          <span>{t('whatsappOfferBtn')}</span>
                        </a>
                      </>
                    )}
                    {offer.status === 'completed' && (
                      <OfferReviewInline offerId={offer.id} lang={lang} />
                    )}
                  </div>
                )}

                {offer.events.length > 0 && (
                  <details className="mt-3 text-xs text-ink-muted">
                    <summary className="cursor-pointer font-medium text-ink">
                      Offer History ({offer.events.length} events)
                    </summary>
                    <ul className="mt-1.5 space-y-1">
                      {offer.events.map((ev) => (
                        <li key={ev.id}>
                          {new Date(ev.createdAt).toLocaleString()} &middot;{' '}
                          <strong>{ev.actor.name}</strong>:{' '}
                          {ev.oldStatus ? `${ev.oldStatus} → ` : ''}
                          <span className="font-semibold capitalize">
                            {ev.newStatus}
                          </span>
                          {ev.offeredPrice
                            ? ` (PKR ${ev.offeredPrice.toLocaleString()} × ${ev.quantity})`
                            : ''}
                          {ev.note ? ` — "${ev.note}"` : ''}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
    </div>
  );
}
