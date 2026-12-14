import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';

const HomePage = lazy(() =>
  import('../pages/HomePage').then((m) => ({ default: m.HomePage })),
);
const CatalogPage = lazy(() =>
  import('../pages/CatalogPage').then((m) => ({ default: m.CatalogPage })),
);
const CompareMarketsPage = lazy(() =>
  import('../pages/CompareMarketsPage').then((m) => ({
    default: m.CompareMarketsPage,
  })),
);
const MarketPricesPage = lazy(() =>
  import('../pages/MarketPricesPage').then((m) => ({
    default: m.MarketPricesPage,
  })),
);
const TrendsPage = lazy(() =>
  import('../pages/TrendsPage').then((m) => ({ default: m.TrendsPage })),
);
const MarketplacePage = lazy(() =>
  import('../pages/MarketplacePage').then((m) => ({
    default: m.MarketplacePage,
  })),
);
const ListingDetailsPage = lazy(() =>
  import('../pages/ListingDetailsPage').then((m) => ({
    default: m.ListingDetailsPage,
  })),
);
const HowItWorksPage = lazy(() =>
  import('../pages/HowItWorksPage').then((m) => ({
    default: m.HowItWorksPage,
  })),
);
const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const RoleDashboardPage = lazy(() =>
  import('../pages/RoleDashboardPage').then((m) => ({
    default: m.RoleDashboardPage,
  })),
);

function PageFallback() {
  return (
    <div className="space-y-4">
      <div className="skeleton-shimmer h-40 w-full rounded-2xl" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="skeleton-shimmer h-32 rounded-2xl" />
        <div className="skeleton-shimmer h-32 rounded-2xl" />
        <div className="skeleton-shimmer h-32 rounded-2xl" />
      </div>
    </div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<PageFallback />}>{node}</Suspense>;
}

function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-gold-600">
        404 &middot; Page Not Found
      </p>
      <h1 className="mt-2 text-2xl font-bold text-ink">
        This page does not exist
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        The link you followed may be outdated or misspelled.
      </p>
      <Link
        to="/"
        className="btn-3d mt-5 inline-block rounded-lg bg-agri-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-agri-700"
      >
        Return to Home
      </Link>
    </section>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: withSuspense(<HomePage />) },
      { path: 'directory', element: withSuspense(<CatalogPage />) },
      { path: 'compare', element: withSuspense(<CompareMarketsPage />) },
      { path: 'market-prices', element: withSuspense(<MarketPricesPage />) },
      { path: 'trends', element: withSuspense(<TrendsPage />) },
      { path: 'marketplace', element: withSuspense(<MarketplacePage />) },
      { path: 'marketplace/:id', element: withSuspense(<ListingDetailsPage />) },
      { path: 'how-it-works', element: withSuspense(<HowItWorksPage />) },
      { path: 'login', element: withSuspense(<LoginPage />) },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>{withSuspense(<ProfilePage />)}</ProtectedRoute>
        ),
      },
      {
        path: 'farmer',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            {withSuspense(<RoleDashboardPage role="farmer" />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'buyer',
        element: (
          <ProtectedRoute allowedRoles={['buyer']}>
            {withSuspense(<RoleDashboardPage role="buyer" />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'reporter',
        element: (
          <ProtectedRoute allowedRoles={['reporter']}>
            {withSuspense(<RoleDashboardPage role="reporter" />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            {withSuspense(<RoleDashboardPage role="admin" />)}
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
