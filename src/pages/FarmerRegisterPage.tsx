import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  claimUniquePhoneAndSaveContact,
  createOrUpdateUserAccount,
  saveFarmerProfile,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { INDIAN_STATES } from '../data/staticData';
import { inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../components/UiHelpers';

export function FarmerRegisterPage() {
  const { user, role, authReady, signInWithGoogle, refreshProfile } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();

  // Returning users who already have a role go straight to their dashboard instead of signing up again
  useEffect(() => {
    if (!authReady || !user || !role) return;
    if (role === 'buyer') navigate('/buyer/dashboard', { replace: true });
    else if (role === 'admin') navigate('/admin/dashboard', { replace: true });
    else navigate('/farmer/dashboard', { replace: true });
  }, [authReady, user, role, navigate]);

  const [form, setForm] = useState({
    displayName: user?.displayName || '',
    phone: '',
    farmName: '',
    village: '',
    district: '',
    state: 'Andhra Pradesh',
    totalAcres: '2.5',
    farmingMethod: 'conventional' as 'conventional' | 'organic' | 'natural' | 'integrated',
    primaryCrops: '',
    fullAddress: '',
    bio: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
      }
      await createOrUpdateUserAccount({
        uid: currentUser.uid,
        role: 'farmer',
        displayName: form.displayName || currentUser.displayName || 'Farmer',
        language,
        onboardingComplete: true,
      });
      await claimUniquePhoneAndSaveContact(
        currentUser.uid,
        form.phone,
        currentUser.email || '',
        form.fullAddress,
      );
      await saveFarmerProfile({
        ownerId: currentUser.uid,
        displayName: form.displayName || currentUser.displayName || 'Farmer',
        farmName: form.farmName,
        village: form.village,
        district: form.district,
        state: form.state,
        totalAcres: Number(form.totalAcres) || 0,
        farmingMethod: form.farmingMethod,
        primaryCrops: form.primaryCrops,
        publicPhone: form.phone,
        publicAddress: form.fullAddress,
        bio: form.bio,
      });
      await refreshProfile();
      navigate('/farmer/dashboard');
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white border border-[#174D32]/15 rounded-2xl p-7 sm:p-10">
          <div className="flex items-center gap-3 mb-2">
            <Sprout className="w-6 h-6 text-[#6EAA45]" />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#174D32]">
              Farmer Registration
            </h1>
          </div>
          <p className="text-sm text-[#55665B] mb-6">
            One mobile number per account. Your farm details, crops, land size, address, and phone number are visible in the public Find Farmers directory so buyers can contact you directly.
          </p>

          {!user && (
            <div className="mb-6 p-4 bg-[#F5F4EC] border border-[#174D32]/15 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#3B4E42]">
                Step 1: Verify your account with Google before saving your farm profile (or click Save below to sign in automatically).
              </p>
              <button
                type="button"
                onClick={() => signInWithGoogle().catch((e) => setError(formatReadableError(e)))}
                className={secondaryBtnCls}
              >
                Sign in with Google
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input
                  required
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  placeholder="Ramesh Naidu"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Mobile Number (Shown in Directory) *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="9876543210"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Farm Name *</label>
                <input
                  required
                  value={form.farmName}
                  onChange={(e) => setForm({ ...form, farmName: e.target.value })}
                  placeholder="Sri Lakshmi Natural Farms"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Total Land (Acres) *</label>
                <input
                  required
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={form.totalAcres}
                  onChange={(e) => setForm({ ...form, totalAcres: e.target.value })}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Village / Mandal</label>
                <input
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  placeholder="Tenali"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>District *</label>
                <input
                  required
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  placeholder="Guntur"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>State *</label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className={inputCls}
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Farming Method *</label>
                <select
                  value={form.farmingMethod}
                  onChange={(e) =>
                    setForm({ ...form, farmingMethod: e.target.value as typeof form.farmingMethod })
                  }
                  className={inputCls}
                >
                  <option value="conventional">Conventional</option>
                  <option value="organic">Organic</option>
                  <option value="natural">Natural Farming (ZBNF)</option>
                  <option value="integrated">Integrated Farming</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelCls}>Primary Crops Grown</label>
              <input
                value={form.primaryCrops}
                onChange={(e) => setForm({ ...form, primaryCrops: e.target.value })}
                placeholder="Paddy, Red Chilli, Turmeric"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Full Farm Address (Shown in Find Farmers Directory)</label>
              <input
                value={form.fullAddress}
                onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
                placeholder="Survey number / road / landmark"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Short Farm Introduction</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Share your soil care practices or typical harvest seasons..."
                className={inputCls}
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <Link to="/register/buyer" className="text-sm font-medium text-[#174D32] hover:underline">
                Registering as a buyer instead?
              </Link>
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? 'Creating Farmer Profile...' : 'Complete Farmer Registration'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
