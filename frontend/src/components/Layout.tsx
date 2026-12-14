import {
  Bell,
  Calculator,
  ChevronDown,
  Globe,
  Map as MapIcon,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../app/ThemeContext';
import {
  getDashboardPathForRole,
  useAuth,
} from '../features/auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type NotificationsResponse,
} from '../services/apiClient';
import { MandiLensLogo } from './BrandIcons';
import { CommandPalette } from './CommandPalette';
import { MarketTicker } from './MarketTicker';

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificationsResponse | null>(null);

  const headerRef = useRef<HTMLElement>(null);
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { isNight, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  // Close open popovers on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
    setExploreOpen(false);
    setNotifOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  // Close popovers on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setExploreOpen(false);
        setNotifOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Subtle header shadow elevation on scroll
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for quick search palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync preferredLanguage when user logs in
  useEffect(() => {
    if (user?.preferredLanguage && user.preferredLanguage !== lang) {
      setLang(user.preferredLanguage);
    }
    // intentionally only sync on user id change so manual toggle works freely
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications(null);
      return;
    }
    try {
      const data = await apiClient.getNotifications();
      setNotifications(data);
    } catch {
      // non-blocking
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setAccountOpen(false);
    await logout();
    navigate('/login');
  };

  const handleMarkRead = async (id: number) => {
    try {
      await apiClient.markNotificationRead(id);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiClient.markAllNotificationsRead();
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const primaryLinks = user
    ? [
        {
          to: getDashboardPathForRole(user.role),
          label: t('navDashboard'),
          end: true,
        },
        { to: '/compare', label: t('navCompare'), end: false },
        { to: '/market-prices', label: t('navPrices'), end: false },
        { to: '/trends', label: t('navTrends'), end: false },
        { to: '/marketplace', label: t('navMarketplace'), end: false },
      ]
    : [
        { to: '/', label: t('navHome'), end: true },
        { to: '/compare', label: t('navCompare'), end: false },
        { to: '/market-prices', label: t('navPrices'), end: false },
        { to: '/trends', label: t('navTrends'), end: false },
        { to: '/marketplace', label: t('navMarketplace'), end: false },
      ];

  const isExploreActive =
    location.pathname.startsWith('/directory') ||
    location.pathname.startsWith('/how-it-works');

  const unreadCount = notifications?.unreadCount ?? 0;

  const localizedRoleLabel =
    user?.role === 'farmer'
      ? t('roleFarmer')
      : user?.role === 'buyer'
        ? t('roleBuyer')
        : user?.role === 'reporter'
          ? t('roleReporter')
          : user?.role === 'admin'
            ? t('roleAdmin')
            : '';

  const userInitials = user
    ? user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('')
    : '';

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <header
        ref={headerRef}
        className={`header-3d sticky top-0 z-30 border-b border-slate-200 transition-shadow duration-300 ${
          scrolled ? 'shadow-lg' : ''
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* LEFT: Premium Brand Lockup */}
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap"
          >
            <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#143627] via-[#1b4332] to-[#2d6a4f] shadow-md ring-1 ring-gold-500/40 transition-transform duration-200 group-hover:scale-105">
              <MandiLensLogo className="h-5 w-5" />
              <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#143627]" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-agri-800 sm:text-lg">
                {t('brand')}
              </span>
              <span className="mt-0.5 hidden text-[10px] font-semibold tracking-wider text-ink-muted xl:block">
                {lang === 'ur' ? 'آل پاکستان منڈی انٹیلی جنس' : 'PAKISTAN AGRI-INTEL'}
              </span>
            </div>
          </Link>

          {/* CENTER: Sleek Single-Line Floating Pill Nav Dock */}
          <nav
            aria-label="Primary"
            className="nav-dock hidden items-center gap-1 rounded-full px-1.5 py-1 lg:flex"
          >
            {primaryLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 xl:text-[13px] ${
                    isActive
                      ? 'nav-pill-active'
                      : 'text-ink-muted hover:bg-agri-100/60 hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {/* Interactive Explore Dropdown (Directory & Map + How It Works) */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={exploreOpen}
                onClick={() => {
                  setExploreOpen((prev) => !prev);
                  setNotifOpen(false);
                  setAccountOpen(false);
                }}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 xl:text-[13px] ${
                  isExploreActive || exploreOpen
                    ? 'nav-pill-active'
                    : 'text-ink-muted hover:bg-agri-100/60 hover:text-ink'
                }`}
              >
                <span>{lang === 'ur' ? 'مزید' : 'Explore'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    exploreOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {exploreOpen && (
                <div className="animate-fade-up absolute end-0 top-11 z-40 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <Link
                    to="/directory"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-agri-100/60"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-agri-100 text-agri-800">
                      <MapIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">
                        {t('navDirectory')}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {lang === 'ur'
                          ? 'پاکستان نقشہ، منڈیاں اور اکائیاں'
                          : 'Live Pakistan map, mandis & units'}
                      </p>
                    </div>
                  </Link>
                  <Link
                    to="/how-it-works"
                    className="mt-1 flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-agri-100/60"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-600">
                      <Calculator className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">
                        {t('navHowItWorks')}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {lang === 'ur'
                          ? 'خالص منافع کا شفاف فارمولا'
                          : 'Transparent net-proceeds formula'}
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* RIGHT: Sleek Interactive Controls Cluster (Always Single-Line) */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t('quickSearchBtn')}
              title="Quick Search & Voice (Ctrl+K)"
              className="nav-action-pill inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-full px-3 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">{t('quickSearchBtn')}</span>
              <kbd className="whitespace-nowrap rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isNight ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              title={isNight ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              className="nav-action-pill inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold text-ink"
            >
              {isNight ? (
                <Sun className="h-3.5 w-3.5 text-gold-500" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-agri-800" />
              )}
              <span className="hidden 2xl:inline">
                {isNight ? t('dayMode') : t('nightMode')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}
              title="Switch English / Urdu"
              className="nav-action-pill inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-bold text-ink"
            >
              <Globe className="h-3.5 w-3.5 text-agri-700" />
              <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            {user ? (
              <div className="relative flex items-center gap-2">
                {/* Notification Bell Icon */}
                <button
                  type="button"
                  aria-label={t('navNotifications')}
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setAccountOpen(false);
                    setExploreOpen(false);
                    void loadNotifications();
                  }}
                  className="nav-action-pill relative inline-flex h-8 w-8 items-center justify-center rounded-full text-ink"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -end-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-fade-up absolute end-0 top-11 z-40 w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold text-ink">
                        {t('navNotifications')} ({unreadCount})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleMarkAllRead()}
                          className="text-[11px] font-semibold text-agri-700 hover:underline"
                        >
                          {t('markAllRead')}
                        </button>
                      )}
                    </div>
                    <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                      {!notifications || notifications.items.length === 0 ? (
                        <p className="py-5 text-center text-xs text-ink-muted">
                          {t('noNotifications')}
                        </p>
                      ) : (
                        notifications.items.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => void handleMarkRead(n.id)}
                            className={`w-full rounded-xl p-2.5 text-start text-xs transition-colors ${
                              n.readAt
                                ? 'bg-slate-50 text-ink-muted'
                                : 'bg-agri-100/70 text-ink'
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 text-[11px]">{n.message}</p>
                            <p
                              dir="ltr"
                              className="mt-1 text-[10px] text-ink-muted"
                            >
                              {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* User Avatar Account Pill Dropdown */}
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setNotifOpen(false);
                    setExploreOpen(false);
                  }}
                  className="nav-action-pill inline-flex items-center gap-2 whitespace-nowrap rounded-full py-1 pe-3 ps-1 text-xs font-semibold text-ink"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-agri-800 text-[10px] font-bold text-white">
                    {userInitials || 'U'}
                  </span>
                  <span className="max-w-24 truncate">{localizedRoleLabel}</span>
                </button>

                {accountOpen && (
                  <div className="animate-fade-up absolute end-0 top-11 z-40 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="truncate text-xs font-bold text-ink">
                        {user.name}
                      </p>
                      <p
                        dir="ltr"
                        className="truncate text-[11px] text-ink-muted"
                      >
                        {user.email || user.phone}
                      </p>
                    </div>
                    <Link
                      to={getDashboardPathForRole(user.role)}
                      className="mt-1 block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-agri-100/60"
                    >
                      {t('navDashboard')}
                    </Link>
                    <Link
                      to="/profile"
                      className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-agri-100/60"
                    >
                      {t('navProfile')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="mt-1 w-full rounded-xl px-3 py-2 text-start text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      {t('navSignOut')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                to="/login"
                className="nav-cta-btn inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold"
              >
                <span>{t('navLogin')}</span>
                <span aria-hidden="true">{lang === 'ur' ? '←' : '→'}</span>
              </NavLink>
            )}
          </div>

          {/* MOBILE COMPACT CONTROLS */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t('quickSearchBtn')}
              className="nav-action-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-ink"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isNight ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              className="nav-action-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-ink"
            >
              {isNight ? (
                <Sun className="h-4 w-4 text-gold-500" />
              ) : (
                <Moon className="h-4 w-4 text-agri-800" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}
              className="nav-action-pill inline-flex h-8 items-center rounded-full px-2.5 text-xs font-bold text-ink"
            >
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="nav-action-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold text-ink"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile"
            className="animate-fade-up border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {[
                ...primaryLinks,
                { to: '/directory', label: t('navDirectory'), end: false },
                { to: '/how-it-works', label: t('navHowItWorks'), end: false },
                ...(user
                  ? [{ to: '/profile', label: t('navProfile'), end: false }]
                  : []),
              ].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2 text-sm font-semibold ${
                      isActive
                        ? 'nav-pill-active'
                        : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {user ? (
                <>
                  <div className="mt-1 rounded-xl border border-slate-200 bg-surface p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink">
                        {t('navNotifications')} ({unreadCount})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleMarkAllRead()}
                          className="font-semibold text-agri-700"
                        >
                          {t('markAllRead')}
                        </button>
                      )}
                    </div>
                    {notifications && notifications.items.length > 0 ? (
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {notifications.items[0].title}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {t('noNotifications')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-ink hover:bg-slate-50"
                  >
                    {t('navSignOut')} ({localizedRoleLabel})
                  </button>
                </>
              ) : (
                <NavLink
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="nav-cta-btn mt-2 rounded-xl px-3 py-2.5 text-center text-sm font-bold"
                >
                  {t('navLogin')}
                </NavLink>
              )}
            </div>
          </nav>
        )}
      </header>

      <MarketTicker />

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-xs sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-base font-bold text-agri-800">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#143627] via-[#1b4332] to-[#2d6a4f]">
                <MandiLensLogo className="h-4 w-4" />
              </span>
              <span>{t('brand')}</span>
            </div>
            <p className="leading-relaxed text-ink-muted">{t('subtitle')}</p>
            <p className="font-semibold text-agri-700">{t('tagline')}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink">
              {t('footerPlatformTitle')}
            </h3>
            <ul className="space-y-1.5 text-ink-muted">
              <li>
                <Link to="/market-prices" className="hover:text-agri-700">
                  {t('navPrices')}
                </Link>
              </li>
              <li>
                <Link to="/marketplace" className="hover:text-agri-700">
                  {t('navMarketplace')}
                </Link>
              </li>
              <li>
                <Link to="/directory" className="hover:text-agri-700">
                  {t('navDirectory')}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-agri-700">
                  {t('navHowItWorks')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink">
              {t('footerToolsTitle')}
            </h3>
            <ul className="space-y-1.5 text-ink-muted">
              <li>
                <Link to="/compare" className="hover:text-agri-700">
                  {t('navCompare')}
                </Link>
              </li>
              <li>
                <Link to="/trends" className="hover:text-agri-700">
                  {t('navTrends')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="hover:text-agri-700"
                >
                  {t('quickSearchBtn')} (Ctrl+K)
                </button>
              </li>
              <li>
                <a
                  href={`${(import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '')}/docs`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-agri-700"
                >
                  {t('footerApiDocs')} ↗
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink">
              {t('footerTrustTitle')}
            </h3>
            <p className="leading-relaxed text-ink-muted">
              {t('footerDataNote')}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-slate-50"
              >
                {isNight ? (
                  <Sun className="h-3.5 w-3.5 text-gold-500" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-agri-800" />
                )}
                <span>{isNight ? t('dayMode') : t('nightMode')}</span>
              </button>
              <button
                type="button"
                onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-slate-50"
              >
                <Globe className="h-3.5 w-3.5 text-agri-700" />
                <span>{lang === 'en' ? 'اردو' : 'English'}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
