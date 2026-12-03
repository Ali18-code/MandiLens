import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import {
  apiClient,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type VerificationStatus,
} from '../services/apiClient';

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
      'Manage users, account statuses, verification, crops, mandis, and market price verification.',
    permissions: [
      'List, verify, suspend, and assign user roles (Live below)',
      'Manage crop catalog, units, and mandis (Phase 3)',
      'Review and verify market price observations (Phase 4)',
    ],
  },
};

export function RoleDashboardPage({ role }: { role: UserRole }) {
  const { user } = useAuth();
  const info = roleSummaries[role];

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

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

  useEffect(() => {
    if (role === 'admin') {
      void fetchUsers();
    }
  }, [role, fetchUsers]);

  const handleAdminUpdate = async (
    targetId: number,
    patch: {
      status?: UserStatus;
      verificationStatus?: VerificationStatus;
      role?: UserRole;
    },
  ) => {
    setAdminError(null);
    try {
      const updated = await apiClient.adminUpdateUserStatus(targetId, patch);
      setUsers((prev) => prev.map((u) => (u.id === targetId ? updated : u)));
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update user.',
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
          <Link
            to="/profile"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
          >
            Edit Profile
          </Link>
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
                void fetchUsers(search);
              }}
              className="flex gap-2"
            >
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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

          {adminError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {adminError}
            </div>
          )}

          <div className="mt-5 overflow-x-auto">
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
                              void handleAdminUpdate(u.id, {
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
                              void handleAdminUpdate(u.id, {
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
                              void handleAdminUpdate(u.id, {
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
        </section>
      )}
    </div>
  );
}
