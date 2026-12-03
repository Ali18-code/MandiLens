import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  getDashboardPathForRole,
  useAuth,
} from '../features/auth/AuthContext';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [role, setRole] = useState<'farmer' | 'buyer'>('farmer');
  const [district, setDistrict] = useState('');
  const [farmName, setFarmName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');

  if (user) {
    const redirectTo =
      (location.state as { from?: string } | null)?.from ||
      getDashboardPathForRole(user.role);
    return <Navigate to={redirectTo} replace />;
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await login({ identifier, password: loginPassword });
      navigate(getDashboardPathForRole(signedIn.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() && !phone.trim()) {
      setError('Please enter at least an email address or a phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        name,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        password: registerPassword,
        role,
        district: district.trim() || undefined,
        farmName: role === 'farmer' ? farmName.trim() || undefined : undefined,
        businessName:
          role === 'buyer' ? businessName.trim() || undefined : undefined,
        businessType:
          role === 'buyer' ? businessType.trim() || undefined : undefined,
      });
      navigate(getDashboardPathForRole(created.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 rounded-md py-2 text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-white text-agri-800 shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 rounded-md py-2 text-sm font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-white text-agri-800 shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-sm font-medium text-ink"
              >
                Email or Phone
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="farmer@example.com or 03001234567"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-ink"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => void handleRegister(e)}
            className="mt-6 space-y-4"
          >
            <div>
              <span className="block text-sm font-medium text-ink">
                I am registering as
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                {(['farmer', 'buyer'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRole(option)}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-semibold capitalize transition-colors ${
                      role === option
                        ? 'border-agri-800 bg-agri-100 text-agri-800'
                        : 'border-slate-300 bg-white text-ink-muted hover:bg-slate-50'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Market reporter and administrator accounts are assigned by an
                admin.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-name"
                className="block text-sm font-medium text-ink"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Muhammad Ali"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium text-ink"
                >
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-sm font-medium text-ink"
                >
                  Phone
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03001234567"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-district"
                className="block text-sm font-medium text-ink"
              >
                District / City
              </label>
              <input
                id="reg-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Faisalabad, Lahore, Multan..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>

            {role === 'farmer' ? (
              <div>
                <label
                  htmlFor="reg-farm"
                  className="block text-sm font-medium text-ink"
                >
                  Farm Name (Optional)
                </label>
                <input
                  id="reg-farm"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="Green Valley Farms"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-business"
                    className="block text-sm font-medium text-ink"
                  >
                    Business Name
                  </label>
                  <input
                    id="reg-business"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Punjab Grain Traders"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-btype"
                    className="block text-sm font-medium text-ink"
                  >
                    Business Type
                  </label>
                  <input
                    id="reg-btype"
                    type="text"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    placeholder="Wholesaler, Mill, Exporter"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="reg-password"
                className="block text-sm font-medium text-ink"
              >
                Password (min. 8 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={registerPassword}
                onChange={(e) => setRegisterPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
