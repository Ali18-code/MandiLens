import { useMemo, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  getDashboardPathForRole,
  useAuth,
} from '../features/auth/AuthContext';

type AuthMode = 'login' | 'register';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_REGEX = /^\+?[0-9\s-]+$/;

function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!PHONE_ALLOWED_REGEX.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function validateLoginFields(identifier: string, password: string) {
  const errors: { identifier?: string; password?: string } = {};
  const trimmedId = identifier.trim();

  if (!trimmedId) {
    errors.identifier = 'Email or phone number is required.';
  } else if (trimmedId.includes('@')) {
    if (!isValidEmail(trimmedId)) {
      errors.identifier = 'Enter a valid email address (e.g. farmer@example.com).';
    }
  } else if (!isValidPhone(trimmedId)) {
    errors.identifier =
      'Enter a valid email address or 10–15 digit phone number (e.g. 03001234567).';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return errors;
}

function validateRegisterFields(fields: {
  name: string;
  email: string;
  phone: string;
  password: string;
}) {
  const errors: {
    name?: string;
    email?: string;
    phone?: string;
    contact?: string;
    password?: string;
  } = {};

  const trimmedName = fields.name.trim();
  const trimmedEmail = fields.email.trim();
  const trimmedPhone = fields.phone.trim();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (trimmedName.length > 120) {
    errors.name = 'Full name must be 120 characters or fewer.';
  }

  if (!trimmedEmail && !trimmedPhone) {
    errors.contact = 'Provide at least an email address or a phone number.';
  }

  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (trimmedPhone && !isValidPhone(trimmedPhone)) {
    errors.phone = 'Enter a valid 10–15 digit phone number (e.g. 03001234567).';
  }

  if (!fields.password) {
    errors.password = 'Password is required.';
  } else if (fields.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (fields.password.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.';
  }

  return errors;
}

function inputClassName(hasError: boolean, isValid: boolean): string {
  const base =
    'mt-1.5 w-full rounded-lg border px-3.5 py-2 text-sm transition-colors focus:outline-none';
  if (hasError) {
    return `${base} border-red-400 bg-red-50/40 focus:border-red-600`;
  }
  if (isValid) {
    return `${base} border-agri-700 bg-white focus:border-agri-800`;
  }
  return `${base} border-slate-300 bg-white focus:border-agri-700`;
}

export function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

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

  const loginErrors = useMemo(
    () => validateLoginFields(identifier, loginPassword),
    [identifier, loginPassword],
  );

  const registerErrors = useMemo(
    () =>
      validateRegisterFields({
        name,
        email,
        phone,
        password: registerPassword,
      }),
    [name, email, phone, registerPassword],
  );

  if (user) {
    const redirectTo =
      (location.state as { from?: string } | null)?.from ||
      getDashboardPathForRole(user.role);
    return <Navigate to={redirectTo} replace />;
  }

  const markTouched = (field: string) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const showError = (field: string, msg?: string) =>
    Boolean(msg && (submitted || touched[field]));

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setTouched({});
    setSubmitted(false);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setError(null);

    if (Object.keys(loginErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const signedIn = await login({
        identifier: identifier.trim(),
        password: loginPassword,
      });
      navigate(getDashboardPathForRole(signedIn.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setError(null);

    if (Object.keys(registerErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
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

  const showContactError = Boolean(
    registerErrors.contact &&
      (submitted || (touched.email && touched.phone)),
  );

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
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
            onClick={() => switchMode('register')}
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
          <form
            noValidate
            onSubmit={(e) => void handleLogin(e)}
            className="mt-6 space-y-4"
          >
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
                value={identifier}
                aria-invalid={showError('identifier', loginErrors.identifier)}
                aria-describedby={
                  showError('identifier', loginErrors.identifier)
                    ? 'login-identifier-error'
                    : undefined
                }
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  markTouched('identifier');
                }}
                onBlur={() => markTouched('identifier')}
                placeholder="farmer@example.com or 03001234567"
                className={inputClassName(
                  showError('identifier', loginErrors.identifier),
                  Boolean(touched.identifier && !loginErrors.identifier),
                )}
              />
              {showError('identifier', loginErrors.identifier) && (
                <p
                  id="login-identifier-error"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {loginErrors.identifier}
                </p>
              )}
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
                value={loginPassword}
                aria-invalid={showError('loginPassword', loginErrors.password)}
                aria-describedby={
                  showError('loginPassword', loginErrors.password)
                    ? 'login-password-error'
                    : undefined
                }
                onChange={(e) => {
                  setLoginPassword(e.target.value);
                  markTouched('loginPassword');
                }}
                onBlur={() => markTouched('loginPassword')}
                className={inputClassName(
                  showError('loginPassword', loginErrors.password),
                  Boolean(touched.loginPassword && !loginErrors.password),
                )}
              />
              {showError('loginPassword', loginErrors.password) && (
                <p
                  id="login-password-error"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {loginErrors.password}
                </p>
              )}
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
            noValidate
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
                value={name}
                aria-invalid={showError('name', registerErrors.name)}
                aria-describedby={
                  showError('name', registerErrors.name)
                    ? 'reg-name-error'
                    : undefined
                }
                onChange={(e) => {
                  setName(e.target.value);
                  markTouched('name');
                }}
                onBlur={() => markTouched('name')}
                placeholder="Muhammad Ali"
                className={inputClassName(
                  showError('name', registerErrors.name),
                  Boolean(touched.name && !registerErrors.name),
                )}
              />
              {showError('name', registerErrors.name) && (
                <p
                  id="reg-name-error"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {registerErrors.name}
                </p>
              )}
            </div>

            <div>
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
                    aria-invalid={
                      showError('email', registerErrors.email) || showContactError
                    }
                    aria-describedby={
                      showError('email', registerErrors.email)
                        ? 'reg-email-error'
                        : undefined
                    }
                    onChange={(e) => {
                      setEmail(e.target.value);
                      markTouched('email');
                    }}
                    onBlur={() => markTouched('email')}
                    placeholder="name@example.com"
                    className={inputClassName(
                      showError('email', registerErrors.email) ||
                        showContactError,
                      Boolean(
                        touched.email &&
                          email.trim() &&
                          !registerErrors.email,
                      ),
                    )}
                  />
                  {showError('email', registerErrors.email) && (
                    <p
                      id="reg-email-error"
                      className="mt-1 text-xs font-medium text-red-600"
                    >
                      {registerErrors.email}
                    </p>
                  )}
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
                    aria-invalid={
                      showError('phone', registerErrors.phone) || showContactError
                    }
                    aria-describedby={
                      showError('phone', registerErrors.phone)
                        ? 'reg-phone-error'
                        : undefined
                    }
                    onChange={(e) => {
                      setPhone(e.target.value);
                      markTouched('phone');
                    }}
                    onBlur={() => markTouched('phone')}
                    placeholder="03001234567"
                    className={inputClassName(
                      showError('phone', registerErrors.phone) ||
                        showContactError,
                      Boolean(
                        touched.phone &&
                          phone.trim() &&
                          !registerErrors.phone,
                      ),
                    )}
                  />
                  {showError('phone', registerErrors.phone) && (
                    <p
                      id="reg-phone-error"
                      className="mt-1 text-xs font-medium text-red-600"
                    >
                      {registerErrors.phone}
                    </p>
                  )}
                </div>
              </div>
              {showContactError && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {registerErrors.contact}
                </p>
              )}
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
                value={registerPassword}
                aria-invalid={showError(
                  'registerPassword',
                  registerErrors.password,
                )}
                aria-describedby={
                  showError('registerPassword', registerErrors.password)
                    ? 'reg-password-error'
                    : 'reg-password-hint'
                }
                onChange={(e) => {
                  setRegisterPassword(e.target.value);
                  markTouched('registerPassword');
                }}
                onBlur={() => markTouched('registerPassword')}
                className={inputClassName(
                  showError('registerPassword', registerErrors.password),
                  Boolean(
                    touched.registerPassword && !registerErrors.password,
                  ),
                )}
              />
              {showError('registerPassword', registerErrors.password) ? (
                <p
                  id="reg-password-error"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {registerErrors.password}
                </p>
              ) : (
                <p id="reg-password-hint" className="mt-1 text-xs text-ink-muted">
                  {registerPassword.length === 0
                    ? 'Use at least 8 characters.'
                    : `${registerPassword.length} characters — looks good.`}
                </p>
              )}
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
