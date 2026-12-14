import { Lock } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../components/ToastContext';
import { useAuth } from '../features/auth/AuthContext';
import { TrustBadgePanel } from '../features/trust/TrustBadgePanel';
import { useI18n } from '../i18n/I18nContext';
import {
  apiClient,
  type PreferredLanguage,
  type UpdateProfilePayload,
} from '../services/apiClient';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const { lang, setLang, t } = useI18n();

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdMessage, setPwdMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] =
    useState<PreferredLanguage>('en');

  // Farmer fields
  const [farmName, setFarmName] = useState('');
  const [farmerDistrict, setFarmerDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [showPhonePublicly, setShowPhonePublicly] = useState(false);

  // Buyer fields
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [buyerDistrict, setBuyerDistrict] = useState('');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone ?? '');
    setPreferredLanguage(user.preferredLanguage);

    if (user.farmerProfile) {
      setFarmName(user.farmerProfile.farmName ?? '');
      setFarmerDistrict(user.farmerProfile.district ?? '');
      setAddress(user.farmerProfile.address ?? '');
      setShowPhonePublicly(user.farmerProfile.showPhonePublicly);
    }

    if (user.buyerProfile) {
      setBusinessName(user.buyerProfile.businessName ?? '');
      setBusinessType(user.buyerProfile.businessType ?? '');
      setBuyerDistrict(user.buyerProfile.district ?? '');
      setShowPhonePublicly(user.buyerProfile.showPhonePublicly);
    }
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    const payload: UpdateProfilePayload = {
      name: name.trim(),
      phone: phone.trim(),
      preferredLanguage,
    };

    if (user.role === 'farmer') {
      payload.farmerProfile = {
        farmName: farmName.trim(),
        district: farmerDistrict.trim(),
        address: address.trim(),
        showPhonePublicly,
      };
    } else if (user.role === 'buyer') {
      payload.buyerProfile = {
        businessName: businessName.trim(),
        businessType: businessType.trim(),
        district: buyerDistrict.trim(),
        showPhonePublicly,
      };
    }

    try {
      await apiClient.updateMe(payload);
      setLang(preferredLanguage);
      await refreshUser();
      setMessage({ kind: 'success', text: t('profileSaved') });
    } catch (err) {
      setMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMessage(null);
    if (newPassword.length < 8) {
      setPwdMessage({ kind: 'error', text: t('valPasswordMin') });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdMessage({
        kind: 'error',
        text:
          lang === 'ur'
            ? 'نیا پاس ورڈ اور تصدیقی پاس ورڈ ایک جیسے نہیں ہیں۔'
            : 'New password and confirmation do not match.',
      });
      return;
    }
    setChangingPwd(true);
    try {
      await apiClient.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      const okMsg =
        lang === 'ur'
          ? 'پاس ورڈ کامیابی سے تبدیل ہو گیا۔'
          : 'Password updated successfully.';
      setPwdMessage({ kind: 'success', text: okMsg });
      showToast(okMsg, 'success');
    } catch (err) {
      setPwdMessage({
        kind: 'error',
        text:
          err instanceof Error ? err.message : 'Unable to change password.',
      });
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t('profileTitle')}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            <span dir="ltr">{user.email || user.phone}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-agri-100 px-3 py-1 text-xs font-semibold capitalize text-agri-800">
            {t('profileRoleLabel')}: {user.role}
          </span>
          <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold capitalize text-gold-600">
            {user.verificationStatus}
          </span>
        </div>
      </div>

      <TrustBadgePanel userId={user.id} />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {message && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 text-sm ${
              message.kind === 'success'
                ? 'border-agri-700/30 bg-agri-100 text-agri-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm font-medium text-ink"
            >
              {t('authFullName')}
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="block text-sm font-medium text-ink"
            >
              {t('authPhone')}
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-lang"
            className="block text-sm font-medium text-ink"
          >
            {t('profileLangLabel')}
          </label>
          <select
            id="profile-lang"
            value={preferredLanguage}
            onChange={(e) =>
              setPreferredLanguage(e.target.value as PreferredLanguage)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none sm:w-56"
          >
            <option value="en">English</option>
            <option value="ur">Urdu (اردو)</option>
          </select>
        </div>

        {user.role === 'farmer' && (
          <div className="space-y-4 border-t border-slate-200 pt-5">
            <h2 className="text-base font-semibold text-ink">
              {t('profileFarmerDetails')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="farm-name"
                  className="block text-sm font-medium text-ink"
                >
                  {t('authFarmName')}
                </label>
                <input
                  id="farm-name"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="farm-district"
                  className="block text-sm font-medium text-ink"
                >
                  {t('authDistrict')}
                </label>
                <input
                  id="farm-district"
                  type="text"
                  value={farmerDistrict}
                  onChange={(e) => setFarmerDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="farm-address"
                className="block text-sm font-medium text-ink"
              >
                {t('profileAddress')}
              </label>
              <input
                id="farm-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={showPhonePublicly}
                onChange={(e) => setShowPhonePublicly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-agri-800"
              />
              {t('profileFarmerPhoneOpt')}
            </label>
          </div>
        )}

        {user.role === 'buyer' && (
          <div className="space-y-4 border-t border-slate-200 pt-5">
            <h2 className="text-base font-semibold text-ink">
              {t('profileBuyerDetails')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="buyer-business"
                  className="block text-sm font-medium text-ink"
                >
                  {t('authBusinessName')}
                </label>
                <input
                  id="buyer-business"
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="buyer-type"
                  className="block text-sm font-medium text-ink"
                >
                  {t('authBusinessType')}
                </label>
                <input
                  id="buyer-type"
                  type="text"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="buyer-district"
                className="block text-sm font-medium text-ink"
              >
                {t('authDistrict')}
              </label>
              <input
                id="buyer-district"
                type="text"
                value={buyerDistrict}
                onChange={(e) => setBuyerDistrict(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-agri-700 focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={showPhonePublicly}
                onChange={(e) => setShowPhonePublicly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-agri-800"
              />
              {t('profileBuyerPhoneOpt')}
            </label>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-3d rounded-lg bg-agri-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
          >
            {saving ? t('profileSaving') : t('profileSave')}
          </button>
        </div>
      </form>

      {/* Security: Change Password */}
      <form
        onSubmit={(e) => void handleChangePassword(e)}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <Lock className="h-4 w-4 text-agri-700" />
            <span>
              {lang === 'ur' ? 'پاس ورڈ تبدیل کریں' : 'Change Password'}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {lang === 'ur'
              ? 'اپنے اکاؤنٹ کی حفاظت کے لیے کم از کم 8 حروف کا مضبوط پاس ورڈ استعمال کریں۔'
              : 'Update your account password using at least 8 characters.'}
          </p>
        </div>

        {pwdMessage && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 text-sm ${
              pwdMessage.kind === 'success'
                ? 'border-agri-700/30 bg-agri-100 text-agri-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {pwdMessage.text}
          </div>
        )}

        <div className="grid items-end gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="pwd-current"
              className="block text-xs font-medium text-ink"
            >
              {lang === 'ur' ? 'موجودہ پاس ورڈ' : 'Current Password'}
            </label>
            <input
              id="pwd-current"
              type="password"
              dir="ltr"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-agri-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="pwd-new"
              className="block text-xs font-medium text-ink"
            >
              {lang === 'ur' ? 'نیا پاس ورڈ' : 'New Password'}
            </label>
            <input
              id="pwd-new"
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-agri-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="pwd-confirm"
              className="block text-xs font-medium text-ink"
            >
              {lang === 'ur' ? 'نئے پاس ورڈ کی تصدیق' : 'Confirm New Password'}
            </label>
            <input
              id="pwd-confirm"
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-agri-700 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={changingPwd}
          className="rounded-lg border border-agri-800 px-4 py-2 text-xs font-semibold text-agri-800 transition-colors hover:bg-agri-100 disabled:opacity-60"
        >
          {changingPwd
            ? t('profileSaving')
            : lang === 'ur'
              ? 'پاس ورڈ اپڈیٹ کریں'
              : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
