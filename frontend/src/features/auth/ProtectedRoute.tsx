import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '../../services/apiClient';
import { getDashboardPathForRole, useAuth } from './AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted">
        Checking your session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-6 shadow-xs sm:p-8">
        <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
          Access Restricted
        </span>
        <h1 className="mt-3 text-xl font-bold text-ink">
          You do not have permission to view this page
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Signed in as <strong className="text-ink">{user.name}</strong> (role:{' '}
          <strong className="capitalize text-ink">{user.role}</strong>).
        </p>
        <Link
          to={getDashboardPathForRole(user.role)}
          className="mt-4 inline-block rounded-md bg-agri-800 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-700"
        >
          Go to my dashboard
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}
