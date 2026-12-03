import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  getDashboardPathForRole,
  useAuth,
} from '../features/auth/AuthContext';

const publicNavLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/directory', label: 'Directory', end: false },
  { to: '/market-prices', label: 'Market Prices', end: false },
  { to: '/marketplace', label: 'Marketplace', end: false },
  { to: '/how-it-works', label: 'How It Works', end: false },
];

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const navLinks = user
    ? [
        { to: getDashboardPathForRole(user.role), label: 'Dashboard', end: true },
        { to: '/directory', label: 'Directory', end: false },
        { to: '/market-prices', label: 'Market Prices', end: false },
        { to: '/marketplace', label: 'Marketplace', end: false },
        { to: '/profile', label: 'Profile', end: false },
      ]
    : publicNavLinks;

  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-agri-800"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-agri-800 text-sm font-bold text-white">
              ML
            </span>
            <span>MandiLens</span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-agri-100 text-agri-800'
                      : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {user ? (
              <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
                <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-gold-600">
                  {user.role}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-slate-100"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `ml-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-agri-900 text-white'
                      : 'bg-agri-800 text-white hover:bg-agri-700'
                  }`
                }
              >
                Login
              </NavLink>
            )}
          </nav>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-ink md:hidden"
          >
            {mobileMenuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile"
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-agri-100 text-agri-800'
                        : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {user ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="mt-1 rounded-md border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  Sign Out ({user.role})
                </button>
              ) : (
                <NavLink
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-1 rounded-md bg-agri-800 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-agri-700"
                >
                  Login
                </NavLink>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-ink">
            MandiLens — Pakistan&apos;s Smart Agricultural Market Intelligence
            Platform
          </p>
          <p>Know the Market. Maximize Your Profit.</p>
        </div>
      </footer>
    </div>
  );
}
