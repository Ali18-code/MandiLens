import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import {
  apiClient,
  type PreferredLanguage,
  type UpdateProfilePayload,
} from '../services/apiClient';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();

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
      await refreshUser();
      setMessage({ kind: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-ink">My Profile</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {user.email || user.phone}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-agri-100 px-3 py-1 text-xs font-semibold capitalize text-agri-800">
            Role: {user.role}
          </span>
          <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold capitalize text-gold-600">
            {user.verificationStatus}
          </span>
        </div>
      </div>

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
              Full Name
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
              Phone Number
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
            Preferred Language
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
            <h2 className="text-base font-semibold text-ink">Farmer Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="farm-name"
                  className="block text-sm font-medium text-ink"
                >
                  Farm Name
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
                  District / City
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
                Area / Address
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
              Allow verified buyers to see my phone number on public listings
            </label>
          </div>
        )}

        {user.role === 'buyer' && (
          <div className="space-y-4 border-t border-slate-200 pt-5">
            <h2 className="text-base font-semibold text-ink">Buyer Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="buyer-business"
                  className="block text-sm font-medium text-ink"
                >
                  Business Name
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
                  Business Type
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
                District / City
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
              Show my phone number to farmers when submitting offers
            </label>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-agri-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agri-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
