import { createBrowserRouter } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { CatalogPage } from '../pages/CatalogPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { PlaceholderPage } from '../pages/PlaceholderPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RoleDashboardPage } from '../pages/RoleDashboardPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'directory', element: <CatalogPage /> },
      {
        path: 'market-prices',
        element: (
          <PlaceholderPage
            title="Market Prices"
            phase="Phase 4 (Price Intelligence)"
            description="Public price directory with crop, mandi, grade, unit, source, observation date, and verification status filters."
          />
        ),
      },
      {
        path: 'marketplace',
        element: (
          <PlaceholderPage
            title="Marketplace"
            phase="Phase 6 (Marketplace)"
            description="Browse published farmer crop listings and connect with verified buyers."
          />
        ),
      },
      {
        path: 'how-it-works',
        element: (
          <PlaceholderPage
            title="How It Works"
            phase="Phase 5 (Profit Engine)"
            description="Transparent explanation of data sources, unit normalization, cost assumptions, and net-proceeds ranking."
          />
        ),
      },
      { path: 'login', element: <LoginPage /> },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'farmer',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <RoleDashboardPage role="farmer" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'buyer',
        element: (
          <ProtectedRoute allowedRoles={['buyer']}>
            <RoleDashboardPage role="buyer" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'reporter',
        element: (
          <ProtectedRoute allowedRoles={['reporter']}>
            <RoleDashboardPage role="reporter" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            <RoleDashboardPage role="admin" />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);
