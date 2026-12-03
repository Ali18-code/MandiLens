import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import {
  apiClient,
  type Crop,
  type Mandi,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type VerificationStatus,
} from '../services/apiClient';

type AdminTab = 'users' | 'crops' | 'mandis';

const roleSummaries: Record<
  UserRole,
  { title: string; subtitle: string; permissions: string[] }
> = {
  farmer: {
    title: 'Farmer Dashboard',
    subtitle:
      'Compare mandi net proceeds, calculate selling costs, manage your crop listings, and respond to buyer offers.',
    permissions: [
      'Manage own farmer profile & contact visibility',
      'Compare mandis & calculate net proceeds (Phase 5)',
      'Create listings & respond to offers (Phase 6)',
    ],
  },
  buyer: {
    title: 'Buyer Dashboard',
    subtitle:
      'Discover published farmer produce listings, submit structured offers, and track farmer responses.',
    permissions: [
      'Manage buyer business profile & verification status',
      'Browse published farmer listings & submit offers (Phase 6)',
      'Track submitted, countered, and accepted offers (Phase 6)',
    ],
  },
  reporter: {
    title: 'Market Reporter Dashboard',
    subtitle:
      'Submit dated mandi price observations with crop, grade, unit, and source for administrator review.',
    permissions: [
      'Submit market price observations for review (Phase 4)',
      'View assigned markets and submission status (Phase 4)',
      'Cannot overwrite verified historical observations',
    ],
  },
  admin: {
    title: 'Administrator Dashboard',
    subtitle:
      'Manage users, account statuses, verification, crops, sale units, mandis, and market price verification.',
    permissions: [
      'List, verify, suspend, and assign user roles',
      'Manage crop catalog, sale units, and mandis',
      'Review and verify market price observations (Phase 4)',
    ],
  },
};

export function RoleDashboardPage({ role }: { role: UserRole }) {
  const { user } = useAuth();
  const info = roleSummaries[role];

  const [adminTab, setAdminTab] = useState<AdminTab>('users');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  // Admin Users state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Admin Crops state
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loadingCrops, setLoadingCrops] = useState(false);
  const [cropNameEn, setCropNameEn] = useState('');
  const [cropNameUr, setCropNameUr] = useState('');
  const [cropCategory, setCropCategory] = useState('Grains');
  const [unitCropId, setUnitCropId] = useState<number | ''>('');
  const [unitCode, setUnitCode] = useState('');
  const [unitLabel, setUnitLabel] = useState('');
  const [unitFactor, setUnitFactor] = useState('');

  // Admin Mandis state
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [loadingMandis, setLoadingMandis] = useState(false);
  const [mandiName, setMandiName] = useState('');
  const [mandiCity, setMandiCity] = useState('');
  const [mandiDistrict, setMandiDistrict] = useState('');
  const [mandiAddress, setMandiAddress] = useState('');

  const fetchUsers = useCallback(async (searchTerm = '') => {
    setLoadingUsers(true);
    setAdminError(null);
    try {
      const data = await apiClient.adminListUsers({
        search: searchTerm || undefined,
      });
      setUsers(data);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to load users.',
      );
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const fetchCrops = useCallback(async () => {
    setLoadingCrops(true);
    setAdminError(null);
    try {
      const data = await apiClient.adminGetCrops();
      setCrops(data);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to load crops.',
      );
    } finally {
      setLoadingCrops(false);
    }
  }, []);

  const fetchMandis = useCallback(async () => {
    setLoadingMandis(true);
    setAdminError(null);
    try {
      const data = await apiClient.adminGetMandis();
      setMandis(data);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to load mandis.',
      );
    } finally {
      setLoadingMandis(false);
    }
  }, []);

  useEffect(() => {
    if (role !== 'admin') return;
    if (adminTab === 'users') void fetchUsers();
    if (adminTab === 'crops') void fetchCrops();
    if (adminTab === 'mandis') void fetchMandis();
  }, [role, adminTab, fetchUsers, fetchCrops, fetchMandis]);

  const handleAdminUserUpdate = async (
    targetId: number,
    patch: {
      status?: UserStatus;
      verificationStatus?: VerificationStatus;
      role?: UserRole;
    },
  ) => {
    setAdminError(null);
    setAdminNotice(null);
    try {
      const updated = await apiClient.adminUpdateUserStatus(targetId, patch);
      setUsers((prev) => prev.map((u) => (u.id === targetId ? updated : u)));
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update user.',
      );
    }
  };

  const handleCreateCrop = async (e: FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminNotice(null);
    try {
      await apiClient.adminCreateCrop({
        nameEn: cropNameEn.trim(),
        nameUr: cropNameUr.trim() || undefined,
        category: cropCategory.trim(),
      });
      setCropNameEn('');
      setCropNameUr('');
      setAdminNotice('Crop created with default kg and maund (40 kg) units.');
      await fetchCrops();
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to create crop.',
      );
    }
  };

  const handleToggleCrop = async (crop: Crop) => {
    setAdminError(null);
    try {
      const updated = await apiClient.adminUpdateCrop(crop.id, {
        active: !crop.active,
      });
      setCrops((prev) => prev.map((c) => (c.id === crop.id ? updated : c)));
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update crop.',
      );
    }
  };

  const handleAddUnit = async (e: FormEvent) => {
    e.preventDefault();
    if (!unitCropId) return;
    setAdminError(null);
    setAdminNotice(null);
    try {
      await apiClient.adminAddCropUnit(Number(unitCropId), {
        unitCode: unitCode.trim(),
        unitLabel: unitLabel.trim(),
        baseUnitFactor: Number(unitFactor),
      });
      setUnitCode('');
      setUnitLabel('');
      setUnitFactor('');
      setAdminNotice('Sale unit added to crop.');
      await fetchCrops();
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to add crop unit.',
      );
    }
  };

  const handleCreateMandi = async (e: FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminNotice(null);
    try {
      await apiClient.adminCreateMandi({
        name: mandiName.trim(),
        city: mandiCity.trim(),
        district: mandiDistrict.trim(),
        address: mandiAddress.trim() || undefined,
      });
      setMandiName('');
      setMandiCity('');
      setMandiDistrict('');
      setMandiAddress('');
      setAdminNotice('Mandi created successfully.');
      await fetchMandis();
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to create mandi.',
      );
    }
  };

  const handleToggleMandi = async (mandi: Mandi) => {
    setAdminError(null);
    try {
      const updated = await apiClient.adminUpdateMandi(mandi.id, {
        active: !mandi.active,
      });
      setMandis((prev) => prev.map((m) => (m.id === mandi.id ? updated : m)));
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update mandi.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-agri-100 px-3 py-1 text-xs font-semibold capitalize text-agri-800">
              {role} workspace
            </span>
            <h1 className="mt-3 text-2xl font-bold text-ink">{info.title}</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
              {info.subtitle}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/directory"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              Browse Directory
            </Link>
            <Link
              to="/profile"
              className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
            >
              Edit Profile
            </Link>
          </div>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {info.permissions.map((perm) => (
            <li
              key={perm}
              className="rounded-lg border border-slate-200 bg-surface p-3.5 text-sm text-ink"
            >
              {perm}
            </li>
          ))}
        </ul>
      </section>

      {role === 'admin' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'users', label: 'Users' },
                  { id: 'crops', label: 'Crops & Units' },
                  { id: 'mandis', label: 'Mandis' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAdminTab(tab.id);
                    setAdminError(null);
                    setAdminNotice(null);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    adminTab === tab.id
                      ? 'bg-agri-800 text-white'
                      : 'bg-slate-100 text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {adminError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {adminError}
            </div>
          )}

          {adminNotice && (
            <div className="mt-4 rounded-lg border border-agri-700/30 bg-agri-100 px-4 py-3 text-sm text-agri-900">
              {adminNotice}
            </div>
          )}

          {adminTab === 'users' && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-ink">
                    User Management
                  </h2>
                  <p className="text-sm text-ink-muted">
                    Verify accounts, update roles, or suspend/activate users.
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void fetchUsers(userSearch);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, phone..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-agri-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-agri-800 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-agri-700"
                  >
                    Search
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto">
                {loadingUsers ? (
                  <p className="py-4 text-sm text-ink-muted">Loading users...</p>
                ) : users.length === 0 ? (
                  <p className="py-4 text-sm text-ink-muted">No users found.</p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-ink-muted">
                      <tr>
                        <th className="py-2.5 pr-4">User</th>
                        <th className="py-2.5 pr-4">Role</th>
                        <th className="py-2.5 pr-4">Verification</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => {
                        const isSelf = user?.id === u.id;
                        return (
                          <tr key={u.id}>
                            <td className="py-3 pr-4">
                              <div className="font-medium text-ink">
                                {u.name} {isSelf ? '(You)' : ''}
                              </div>
                              <div className="text-xs text-ink-muted">
                                {u.email || u.phone}
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <select
                                aria-label={`Role for ${u.name}`}
                                disabled={isSelf}
                                value={u.role}
                                onChange={(e) =>
                                  void handleAdminUserUpdate(u.id, {
                                    role: e.target.value as UserRole,
                                  })
                                }
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs capitalize disabled:opacity-50"
                              >
                                <option value="farmer">farmer</option>
                                <option value="buyer">buyer</option>
                                <option value="reporter">reporter</option>
                                <option value="admin">admin</option>
                              </select>
                            </td>
                            <td className="py-3 pr-4">
                              <select
                                aria-label={`Verification for ${u.name}`}
                                value={u.verificationStatus}
                                onChange={(e) =>
                                  void handleAdminUserUpdate(u.id, {
                                    verificationStatus: e.target
                                      .value as VerificationStatus,
                                  })
                                }
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs capitalize"
                              >
                                <option value="unverified">unverified</option>
                                <option value="pending">pending</option>
                                <option value="verified">verified</option>
                              </select>
                            </td>
                            <td className="py-3">
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() =>
                                  void handleAdminUserUpdate(u.id, {
                                    status:
                                      u.status === 'active'
                                        ? 'suspended'
                                        : 'active',
                                  })
                                }
                                className={`rounded-md px-3 py-1 text-xs font-semibold capitalize disabled:opacity-50 ${
                                  u.status === 'active'
                                    ? 'bg-agri-100 text-agri-800 hover:bg-red-100 hover:text-red-700'
                                    : 'bg-red-100 text-red-700 hover:bg-agri-100 hover:text-agri-800'
                                }`}
                              >
                                {u.status}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {adminTab === 'crops' && (
            <div className="mt-5 space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={(e) => void handleCreateCrop(e)}
                  className="space-y-3 rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <h2 className="text-base font-semibold text-ink">Add Crop</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={cropNameEn}
                      onChange={(e) => setCropNameEn(e.target.value)}
                      placeholder="English name (e.g. Sugarcane)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={cropNameUr}
                      onChange={(e) => setCropNameUr(e.target.value)}
                      placeholder="Urdu name (e.g. گنا)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      required
                      value={cropCategory}
                      onChange={(e) => setCropCategory(e.target.value)}
                      placeholder="Category (Grains, Vegetables, Cash Crops)"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                    >
                      Add Crop
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={(e) => void handleAddUnit(e)}
                  className="space-y-3 rounded-xl border border-slate-200 bg-surface p-4"
                >
                  <h2 className="text-base font-semibold text-ink">
                    Add Sale Unit to Crop
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      required
                      value={unitCropId}
                      onChange={(e) =>
                        setUnitCropId(
                          e.target.value ? Number(e.target.value) : '',
                        )
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select crop...</option>
                      {crops.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameEn}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={unitCode}
                      onChange={(e) => setUnitCode(e.target.value)}
                      placeholder="Unit code (e.g. crate_20kg)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={unitLabel}
                      onChange={(e) => setUnitLabel(e.target.value)}
                      placeholder="Label (20 kg Crate)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-1"
                    />
                    <input
                      type="number"
                      required
                      step="0.01"
                      min="0.01"
                      value={unitFactor}
                      onChange={(e) => setUnitFactor(e.target.value)}
                      placeholder="kg factor (20)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                    >
                      Add Unit
                    </button>
                  </div>
                </form>
              </div>

              {loadingCrops ? (
                <p className="text-sm text-ink-muted">Loading crops...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-ink-muted">
                      <tr>
                        <th className="py-2.5 pr-4">Crop</th>
                        <th className="py-2.5 pr-4">Category</th>
                        <th className="py-2.5 pr-4">Units</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {crops.map((crop) => (
                        <tr key={crop.id}>
                          <td className="py-3 pr-4">
                            <span className="font-medium text-ink">
                              {crop.nameEn}
                            </span>
                            {crop.nameUr && (
                              <span className="ml-2 text-xs text-agri-700">
                                ({crop.nameUr})
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-ink-muted">
                            {crop.category}
                          </td>
                          <td className="py-3 pr-4 text-xs text-ink-muted">
                            {crop.units
                              .map(
                                (u) =>
                                  `${u.unitCode} (${Number(u.baseUnitFactor)} kg)`,
                              )
                              .join(', ')}
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleCrop(crop)}
                              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                crop.active
                                  ? 'bg-agri-100 text-agri-800'
                                  : 'bg-slate-200 text-ink-muted'
                              }`}
                            >
                              {crop.active ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {adminTab === 'mandis' && (
            <div className="mt-5 space-y-6">
              <form
                onSubmit={(e) => void handleCreateMandi(e)}
                className="grid gap-3 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  type="text"
                  required
                  minLength={2}
                  value={mandiName}
                  onChange={(e) => setMandiName(e.target.value)}
                  placeholder="Mandi name"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={mandiCity}
                  onChange={(e) => setMandiCity(e.target.value)}
                  placeholder="City"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={mandiDistrict}
                  onChange={(e) => setMandiDistrict(e.target.value)}
                  placeholder="District"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={mandiAddress}
                  onChange={(e) => setMandiAddress(e.target.value)}
                  placeholder="Address (optional)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
                >
                  Add Mandi
                </button>
              </form>

              {loadingMandis ? (
                <p className="text-sm text-ink-muted">Loading mandis...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-ink-muted">
                      <tr>
                        <th className="py-2.5 pr-4">Mandi</th>
                        <th className="py-2.5 pr-4">City / District</th>
                        <th className="py-2.5 pr-4">Address</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {mandis.map((mandi) => (
                        <tr key={mandi.id}>
                          <td className="py-3 pr-4 font-medium text-ink">
                            {mandi.name}
                          </td>
                          <td className="py-3 pr-4 text-ink-muted">
                            {mandi.city} ({mandi.district})
                          </td>
                          <td className="py-3 pr-4 text-xs text-ink-muted">
                            {mandi.address || '—'}
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleMandi(mandi)}
                              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                mandi.active
                                  ? 'bg-agri-100 text-agri-800'
                                  : 'bg-slate-200 text-ink-muted'
                              }`}
                            >
                              {mandi.active ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
