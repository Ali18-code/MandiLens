import { Package, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../components/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  apiClient,
  type Crop,
  type FarmInventoryItem,
} from '../../services/apiClient';

export function FarmInventoryPanel() {
  const { lang } = useI18n();
  const { showToast } = useToast();

  const [crops, setCrops] = useState<Crop[]>([]);
  const [items, setItems] = useState<FarmInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cropId, setCropId] = useState<number | ''>('');
  const [unitId, setUnitId] = useState<number | ''>('');
  const [grade, setGrade] = useState('A');
  const [totalQuantity, setTotalQuantity] = useState('');
  const [soldQuantity, setSoldQuantity] = useState('0');
  const [harvestDate, setHarvestDate] = useState('');
  const [expectedSellDate, setExpectedSellDate] = useState('');
  const [storageNote, setStorageNote] = useState('');

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cropsData, invData] = await Promise.all([
        apiClient.getCrops(),
        apiClient.getInventory(),
      ]);
      setCrops(cropsData);
      setItems(invData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load farm inventory.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const selectedCrop = crops.find((c) => c.id === Number(cropId));

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!cropId || !unitId) return;
    setError(null);
    try {
      await apiClient.createInventoryItem({
        cropId: Number(cropId),
        unitId: Number(unitId),
        grade: grade.trim() || 'A',
        totalQuantity: Number(totalQuantity),
        soldQuantity: Number(soldQuantity) || 0,
        harvestDate: harvestDate || undefined,
        expectedSellDate: expectedSellDate || undefined,
        storageNote: storageNote.trim() || undefined,
      });
      setTotalQuantity('');
      setSoldQuantity('0');
      setStorageNote('');
      showToast(
        lang === 'ur' ? 'فصل اسٹاک شامل ہو گیا۔' : 'Farm stock lot recorded.',
        'success',
      );
      await loadInventory();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add inventory lot.',
      );
    }
  };

  const handleIncrementSold = async (item: FarmInventoryItem, delta: number) => {
    const nextSold = Math.min(
      item.totalQuantity,
      Math.max(0, Math.round((item.soldQuantity + delta) * 100) / 100),
    );
    try {
      const updated = await apiClient.updateInventoryItem(item.id, {
        soldQuantity: nextSold,
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update stock.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiClient.deleteInventoryItem(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove stock.');
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
          <Package className="h-5 w-5 text-agri-700" />
          <span>
            {lang === 'ur'
              ? 'فارم انوینٹری اور فصل اسٹاک'
              : 'Farm Inventory & Harvest Stock Tracker'}
          </span>
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          {lang === 'ur'
            ? 'دستیاب فصل، فروخت شدہ مقدار، باقی اسٹاک، کٹائی اور متوقع فروخت کی تاریخ ٹریک کریں۔'
            : 'Track harvested crop stock, quantity already sold, remaining stock, and expected selling dates.'}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="grid items-end gap-3 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'فصل' : 'Crop'}
          </label>
          <select
            required
            value={cropId}
            onChange={(e) => {
              setCropId(e.target.value ? Number(e.target.value) : '');
              setUnitId('');
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          >
            <option value="">{lang === 'ur' ? 'منتخب کریں...' : 'Select crop...'}</option>
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'ur' && c.nameUr ? `${c.nameUr} (${c.nameEn})` : c.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'اکائی' : 'Unit'}
          </label>
          <select
            required
            disabled={!selectedCrop}
            value={unitId}
            onChange={(e) =>
              setUnitId(e.target.value ? Number(e.target.value) : '')
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs disabled:opacity-50"
          >
            <option value="">{lang === 'ur' ? 'منتخب کریں...' : 'Select unit...'}</option>
            {selectedCrop?.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.unitLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'کل اسٹاک مقدار' : 'Total Harvest Stock'}
          </label>
          <input
            type="number"
            required
            min="0.1"
            step="any"
            value={totalQuantity}
            onChange={(e) => setTotalQuantity(e.target.value)}
            placeholder="200"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'فروخت شدہ مقدار' : 'Already Sold'}
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={soldQuantity}
            onChange={(e) => setSoldQuantity(e.target.value)}
            placeholder="0"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'گریڈ' : 'Grade'}
          </label>
          <input
            type="text"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder="A"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'کٹائی کی تاریخ' : 'Harvest Date'}
          </label>
          <input
            type="date"
            value={harvestDate}
            onChange={(e) => setHarvestDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink">
            {lang === 'ur' ? 'متوقع فروخت تاریخ' : 'Expected Sell Date'}
          </label>
          <input
            type="date"
            value={expectedSellDate}
            onChange={(e) => setExpectedSellDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          className="btn-3d rounded-lg bg-agri-800 px-4 py-2 text-xs font-semibold text-white hover:bg-agri-700"
        >
          {lang === 'ur' ? 'اسٹاک محفوظ کریں' : 'Add Stock Lot'}
        </button>

        <div className="sm:col-span-2 lg:col-span-4">
          <input
            type="text"
            value={storageNote}
            onChange={(e) => setStorageNote(e.target.value)}
            placeholder={
              lang === 'ur'
                ? 'گودام یا نمی کی تفصیل (اختیاری)...'
                : 'Optional storage/moisture notes...'
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          />
        </div>
      </form>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="skeleton-shimmer h-28 rounded-xl" />
          <div className="skeleton-shimmer h-28 rounded-xl" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-ink-muted">
          {lang === 'ur'
            ? 'ابھی تک کوئی اسٹاک ریکارڈ نہیں۔ اوپر اپنی کٹائی کی فصل شامل کریں۔'
            : 'No farm inventory lots recorded yet. Add your harvested crop stock above.'}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => {
            const soldPct =
              item.totalQuantity > 0
                ? Math.min(
                    100,
                    Math.round((item.soldQuantity / item.totalQuantity) * 100),
                  )
                : 0;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-surface p-4 text-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {lang === 'ur' && item.crop.nameUr
                          ? item.crop.nameUr
                          : item.crop.nameEn}{' '}
                        <span className="text-xs font-medium text-ink-muted">
                          ({lang === 'ur' ? 'گریڈ' : 'Grade'} {item.grade})
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {lang === 'ur' ? 'باقی:' : 'Remaining:'}{' '}
                        <strong className="tabular-nums text-agri-800">
                          {item.remainingQuantity} {item.unit.unitCode}
                        </strong>{' '}
                        / {item.totalQuantity} ({lang === 'ur' ? 'فروخت:' : 'Sold:'}{' '}
                        {item.soldQuantity})
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete stock lot"
                      onClick={() => void handleDelete(item.id)}
                      className="rounded-md p-1 text-ink-muted hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      style={{ width: `${soldPct}%` }}
                      className="h-full rounded-full bg-agri-700 transition-all"
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-ink-muted">
                    {item.harvestDate && (
                      <span>
                        {lang === 'ur' ? 'کٹائی:' : 'Harvest:'}{' '}
                        <span dir="ltr">{item.harvestDate}</span>
                      </span>
                    )}
                    {item.expectedSellDate && (
                      <span>
                        {lang === 'ur' ? 'فروخت ہدف:' : 'Target Sell:'}{' '}
                        <span dir="ltr">{item.expectedSellDate}</span>
                      </span>
                    )}
                  </div>
                  {item.storageNote && (
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {item.storageNote}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2.5">
                  <button
                    type="button"
                    disabled={item.remainingQuantity <= 0}
                    onClick={() =>
                      void handleIncrementSold(
                        item,
                        Math.min(10, item.remainingQuantity),
                      )
                    }
                    className="rounded-md bg-agri-100 px-2.5 py-1 text-[11px] font-semibold text-agri-800 hover:bg-agri-800 hover:text-white disabled:opacity-40"
                  >
                    +10 {item.unit.unitCode} {lang === 'ur' ? 'فروخت' : 'Sold'}
                  </button>
                  <button
                    type="button"
                    disabled={item.remainingQuantity <= 0}
                    onClick={() =>
                      void handleIncrementSold(item, item.remainingQuantity)
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-slate-50 disabled:opacity-40"
                  >
                    {lang === 'ur' ? 'مکمل فروخت' : 'Mark All Sold'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
