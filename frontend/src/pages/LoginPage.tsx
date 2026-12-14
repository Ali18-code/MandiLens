import { useMemo, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../components/ToastContext';
import {
  getDashboardPathForRole,
  useAuth,
} from '../features/auth/AuthContext';
import { useI18n, type TranslationKey } from '../i18n/I18nContext';
import { apiClient } from '../services/apiClient';

type AuthMode = 'login' | 'register' | 'reset';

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

function validateLoginFields(
  identifier: string,
  password: string,
  t: (k: TranslationKey) => string,
) {
  const errors: { identifier?: string; password?: string } = {};
  const trimmedId = identifier.trim();

  if (!trimmedId) {
    errors.identifier = t('valIdRequired');
  } else if (trimmedId.includes('@')) {
    if (!isValidEmail(trimmedId)) {
      errors.identifier = t('valEmailInvalid');
    }
  } else if (!isValidPhone(trimmedId)) {
    errors.identifier = t('valIdInvalid');
  }

  if (!password) {
    errors.password = t('valPasswordRequired');
  } else if (password.length < 8) {
    errors.password = t('valPasswordMin');
  }

  return errors;
}

function validateRegisterFields(
  fields: {
    name: string;
    email: string;
    phone: string;
    password: string;
  },
  t: (k: TranslationKey) => string,
) {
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
    errors.name = t('valNameRequired');
  } else if (trimmedName.length < 2) {
    errors.name = t('valNameMin');
  }

  if (!trimmedEmail && !trimmedPhone) {
    errors.contact = t('valContactRequired');
  }

  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    errors.email = t('valEmailInvalid');
  }

  if (trimmedPhone && !isValidPhone(trimmedPhone)) {
    errors.phone = t('valPhoneInvalid');
  }

  if (!fields.password) {
    errors.password = t('valPasswordRequired');
  } else if (fields.password.length < 8) {
    errors.password = t('valPasswordMin');
  } else if (fields.password.length > 72) {
    errors.password = t('valPasswordMax');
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
  const { showToast } = useToast();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetInfo, setResetInfo] = useState<string | null>(null);
  const [demoResetCode, setDemoResetCode] = useState<string | null>(null);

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
    () => validateLoginFields(identifier, loginPassword, t),
    [identifier, loginPassword, t],
  );

  const registerErrors = useMemo(
    () =>
      validateRegisterFields(
        { name, email, phone, password: registerPassword },
        t,
      ),
    [name, email, phone, registerPassword, t],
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

    if (Object.keys(loginErrors).length > 0) return;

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

    if (Object.keys(registerErrors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        password: registerPassword,
        role,
        preferredLanguage: lang,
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
    registerErrors.contact && (submitted || (touched.email && touched.phone)),
  );

  return (
    <div className="mx-auto max-w-lg">
      <div className="card-3d rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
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
            {t('authSignIn')}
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
            {t('authCreateAccount')}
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
                {t('authEmailOrPhone')}
              </label>
              <input
                id="login-identifier"
                type="text"
                dir="ltr"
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
                placeholder="farmer@example.com / 03001234567"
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
                {t('authPassword')}
              </label>
              <input
                id="login-password"
                type="password"
                dir="ltr"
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

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setResetStep('request');
                  setResetIdentifier(identifier);
                  setResetCode('');
                  setResetNewPassword('');
                  setResetInfo(null);
                  setDemoResetCode(null);
                  setError(null);
                }}
                className="text-xs font-semibold text-agri-700 hover:underline"
              >
                {lang === 'ur' ? 'پاس ورڈ بھول گئے؟' : 'Forgot password?'}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
            >
              {submitting ? t('authSigningIn') : t('authSignIn')}
            </button>
          </form>
        ) : mode === 'reset' ? (
          <div className="mt-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-ink">
                {lang === 'ur' ? 'پاس ورڈ ری سیٹ کریں' : 'Reset Password'}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {lang === 'ur'
                  ? 'اپنا ای میل یا فون نمبر درج کریں تاکہ 6 ہندسوں کا ری سیٹ کوڈ حاصل کریں۔'
                  : 'Enter your registered email or phone number to receive a 6-digit reset code.'}
              </p>
            </div>

            {resetInfo && (
              <div className="rounded-lg border border-agri-700/30 bg-agri-100 px-3.5 py-2.5 text-xs text-agri-900">
                <p>{resetInfo}</p>
                {demoResetCode && (
                  <p dir="ltr" className="mt-1 font-mono font-bold">
                    Dev Reset Code: {demoResetCode}
                  </p>
                )}
              </div>
            )}

            {resetStep === 'request' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setError(null);
                  setSubmitting(true);
                  try {
                    const res = await apiClient.forgotPassword(
                      resetIdentifier.trim(),
                    );
                    setResetInfo(res.message);
                    setDemoResetCode(res.demoResetCode ?? null);
                    setResetStep('confirm');
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : 'Unable to request password reset.',
                    );
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="reset-id"
                    className="block text-sm font-medium text-ink"
                  >
                    {t('authEmailOrPhone')}
                  </label>
                  <input
                    id="reset-id"
                    type="text"
                    dir="ltr"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="farmer@mandilens.demo"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
                >
                  {submitting
                    ? '...'
                    : lang === 'ur'
                      ? 'ری سیٹ کوڈ حاصل کریں'
                      : 'Send 6-Digit Reset Code'}
                </button>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setError(null);
                  setSubmitting(true);
                  try {
                    const res = await apiClient.resetPassword({
                      identifier: resetIdentifier.trim(),
                      code: resetCode.trim(),
                      newPassword: resetNewPassword,
                    });
                    showToast(res.message, 'success');
                    setIdentifier(resetIdentifier.trim());
                    setMode('login');
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : 'Unable to reset password.',
                    );
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="reset-code"
                    className="block text-sm font-medium text-ink"
                  >
                    {lang === 'ur' ? '6 ہندسوں کا کوڈ' : '6-Digit Reset Code'}
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    dir="ltr"
                    required
                    minLength={6}
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm tracking-widest focus:border-agri-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reset-new-pwd"
                    className="block text-sm font-medium text-ink"
                  >
                    {t('authPasswordMin')}
                  </label>
                  <input
                    id="reset-new-pwd"
                    type="password"
                    dir="ltr"
                    required
                    minLength={8}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-agri-700 disabled:opacity-60"
                >
                  {submitting
                    ? '...'
                    : lang === 'ur'
                      ? 'نیا پاس ورڈ محفوظ کریں'
                      : 'Confirm New Password'}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-semibold text-ink-muted hover:text-ink"
            >
              {lang === 'ur' ? 'سائن ان پر واپس جائیں' : 'Back to Sign In'}
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) => void handleRegister(e)}
            className="mt-6 space-y-4"
          >
            <div>
              <span className="block text-sm font-medium text-ink">
                {t('authRegisterAs')}
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                {(['farmer', 'buyer'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRole(option)}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      role === option
                        ? 'border-agri-800 bg-agri-100 text-agri-800'
                        : 'border-slate-300 bg-white text-ink-muted hover:bg-slate-50'
                    }`}
                  >
                    {option === 'farmer' ? t('roleFarmer') : t('roleBuyer')}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {t('authAdminAssignedNote')}
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-name"
                className="block text-sm font-medium text-ink"
              >
                {t('authFullName')}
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
                    {t('authEmail')}
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    aria-invalid={
                      showError('email', registerErrors.email) ||
                      showContactError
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
                        touched.email && email.trim() && !registerErrors.email,
                      ),
                    )}
                  />
                  {showError('email', registerErrors.email) && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {registerErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-sm font-medium text-ink"
                  >
                    {t('authPhone')}
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    aria-invalid={
                      showError('phone', registerErrors.phone) ||
                      showContactError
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
                        touched.phone && phone.trim() && !registerErrors.phone,
                      ),
                    )}
                  />
                  {showError('phone', registerErrors.phone) && (
                    <p className="mt-1 text-xs font-medium text-red-600">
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
                {t('authDistrict')}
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
                  {t('authFarmName')}
                </label>
                <input
                  id="reg-farm"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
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
                    {t('authBusinessName')}
                  </label>
                  <input
                    id="reg-business"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-btype"
                    className="block text-sm font-medium text-ink"
                  >
                    {t('authBusinessType')}
                  </label>
                  <input
                    id="reg-btype"
                    type="text"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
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
                {t('authPasswordMin')}
              </label>
              <input
                id="reg-password"
                type="password"
                dir="ltr"
                value={registerPassword}
                aria-invalid={showError(
                  'registerPassword',
                  registerErrors.password,
                )}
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
                <p className="mt-1 text-xs font-medium text-red-600">
                  {registerErrors.password}
                </p>
              ) : (
                <p className="mt-1 text-xs text-ink-muted">
                  {registerPassword.length === 0
                    ? t('authPasswordHintEmpty')
                    : `${registerPassword.length} ${t('authPasswordHintGood')}`}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-3d w-full rounded-lg bg-agri-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
            >
              {submitting ? t('authCreatingAccount') : t('authCreateAccount')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
