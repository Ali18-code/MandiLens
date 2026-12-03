import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient, type Crop, type Mandi } from '../services/apiClient';

type DirectoryTab = 'crops' | 'mandis';

export function CatalogPage() {
  const [tab, setTab] = useState<DirectoryTab>('crops');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [cropSearch, setCropSearch] = useState('');
  const [cropCategory, setCropCategory] = useState('');
  const [mandiSearch, setMandiSearch] = useState('');
  const [mandiDistrict, setMandiDistrict] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cropsData, mandisData] = await Promise.all([
        apiClient.getCrops(),
        apiClient.getMandis(),
      ]);
      setCrops(cropsData);
      setMandis(mandisData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load directory data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const categories = useMemo(
    () => Array.from(new Set(crops.map((c) => c.category))).sort(),
    [crops],
  );

  const districts = useMemo(
    () => Array.from(new Set(mandis.map((m) => m.district))).sort(),
    [mandis],
  );

  const filteredCrops = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    return crops.filter((crop) => {
      if (cropCategory && crop.category !== cropCategory) return false;
      if (!q) return true;
      return (
        crop.nameEn.toLowerCase().includes(q) ||
        (crop.nameUr?.toLowerCase().includes(q) ?? false) ||
        crop.category.toLowerCase().includes(q)
      );
    });
  }, [crops, cropSearch, cropCategory]);

  const filteredMandis = useMemo(() => {
    const q = mandiSearch.trim().toLowerCase();
    return mandis.filter((mandi) => {
      if (mandiDistrict && mandi.district !== mandiDistrict) return false;
      if (!q) return true;
      return (
        mandi.name.toLowerCase().includes(q) ||
        mandi.city.toLowerCase().includes(q) ||
        mandi.district.toLowerCase().includes(q) ||
        (mandi.address?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [mandis, mandiSearch, mandiDistrict]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">
              Crop &amp; Mandi Directory
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Browse supported crops, standardized sale-unit conversions, and
              registered agricultural markets.
            </p>
          </div>
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('crops')}
              className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                tab === 'crops'
                  ? 'bg-white text-agri-800 shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Crops ({crops.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('mandis')}
              className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                tab === 'mandis'
                  ? 'bg-white text-agri-800 shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Mandis ({mandis.length})
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-gold-500/30 bg-gold-100/70 px-4 py-2.5 text-xs text-ink">
          <strong>Note:</strong> Seeded crops and markets around Faisalabad,
          Lahore, and Multan are <strong>demonstration sample data</strong> for
          local evaluation — not a claim of official nationwide coverage.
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

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
          Loading directory...
        </div>
      ) : tab === 'crops' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              value={cropSearch}
              onChange={(e) => setCropSearch(e.target.value)}
              placeholder="Search crops (English or Urdu)..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none sm:max-w-xs"
            />
            <select
              aria-label="Filter by crop category"
              value={cropCategory}
              onChange={(e) => setCropCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {filteredCrops.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
              No crops match your filters.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCrops.map((crop) => (
                <article
                  key={crop.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold text-ink">
                        {crop.nameEn}
                      </h2>
                      {crop.nameUr && (
                        <p
                          dir="rtl"
                          className="mt-0.5 text-sm font-medium text-agri-700"
                        >
                          {crop.nameUr}
                        </p>
                      )}
                    </div>
                    <span className="rounded-full bg-agri-100 px-2.5 py-0.5 text-xs font-semibold text-agri-800">
                      {crop.category}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                      Supported Sale Units
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-ink">
                      {crop.units.map((u) => (
                        <li
                          key={u.id}
                          className="flex items-center justify-between rounded-md bg-surface px-2.5 py-1.5"
                        >
                          <span className="font-medium">{u.unitLabel}</span>
                          <span className="text-ink-muted">
                            {Number(u.baseUnitFactor)} kg
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              value={mandiSearch}
              onChange={(e) => setMandiSearch(e.target.value)}
              placeholder="Search mandis by name, city, or district..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none sm:max-w-xs"
            />
            <select
              aria-label="Filter by district"
              value={mandiDistrict}
              onChange={(e) => setMandiDistrict(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
            >
              <option value="">All Districts</option>
              {districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          {filteredMandis.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
              No mandis match your filters.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMandis.map((mandi) => (
                <article
                  key={mandi.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-ink">
                      {mandi.name}
                    </h2>
                    <span className="rounded-full bg-agri-100 px-2.5 py-0.5 text-xs font-semibold text-agri-800">
                      Active
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-agri-700">
                    {mandi.city} &middot; District {mandi.district}
                  </p>
                  {mandi.address && (
                    <p className="mt-1 text-xs text-ink-muted">
                      {mandi.address}
                    </p>
                  )}
                  {mandi.latitude && mandi.longitude && (
                    <p className="mt-2 text-xs text-ink-muted">
                      Coordinates: {Number(mandi.latitude).toFixed(4)},{' '}
                      {Number(mandi.longitude).toFixed(4)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
