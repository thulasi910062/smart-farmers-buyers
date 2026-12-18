import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  claimUniquePhoneAndSaveContact,
  createOrUpdateUserAccount,
  saveBuyerProfile,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { INDIAN_STATES } from '../data/staticData';
import { inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../components/UiHelpers';

export function BuyerRegisterPage() {
  const { user, role, authReady, signInWithGoogle, refreshProfile } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();

  // Returning users who already have a role go straight to their dashboard instead of signing up again
  useEffect(() => {
    if (!authReady || !user || !role) return;
    if (role === 'farmer') navigate('/farmer/dashboard', { replace: true });
    else if (role === 'admin') navigate('/admin/dashboard', { replace: true });
    else navigate('/buyer/dashboard', { replace: true });
  }, [authReady, user, role, navigate]);

  const [form, setForm] = useState({
    displayName: user?.displayName || '',
    phone: '',
    businessName: '',
    buyerType: 'wholesaler' as 'wholesaler' | 'retailer' | 'processor' | 'exporter' | 'fpo' | 'household',
    district: '',
    state: 'Telangana',
    purchasePurpose: '',
    preferredCrops: '',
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
        role: 'buyer',
        displayName: form.displayName || currentUser.displayName || 'Buyer',
        language,
        onboardingComplete: true,
      });
      await claimUniquePhoneAndSaveContact(
        currentUser.uid,
        form.phone,
        currentUser.email || '',
        form.fullAddress,
      );
      await saveBuyerProfile({
        ownerId: currentUser.uid,
        displayName: form.displayName || currentUser.displayName || 'Buyer',
        businessName: form.businessName,
        buyerType: form.buyerType,
        district: form.district,
        state: form.state,
        purchasePurpose: form.purchasePurpose,
        preferredCrops: form.preferredCrops,
        publicPhone: form.phone,
        publicAddress: form.fullAddress,
        bio: form.bio,
      });
      await refreshProfile();
      navigate('/buyer/dashboard');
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
            <ShoppingBag className="w-6 h-6 text-[#E9A23B]" />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#174D32]">
              Buyer Registration
            </h1>
          </div>
          <p className="text-sm text-[#55665B] mb-6">
            Source directly from local and nationwide farmers with digital legal agreements and advance payment tracking. Your business name, address, and phone number appear in the public Find Buyers directory.
          </p>

          {!user && (
            <div className="mb-6 p-4 bg-[#F5F4EC] border border-[#174D32]/15 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#3B4E42]">
                Step 1: Sign in with Google to verify your buyer account before saving.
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
                <label className={labelCls}>Contact Person Name *</label>
                <input
                  required
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  placeholder="Anitha Reddy"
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
                  placeholder="9848012345"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Business / Company Name *</label>
                <input
                  required
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  placeholder="Deccan Fresh Foods Pvt Ltd"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Buyer Type *</label>
                <select
                  value={form.buyerType}
                  onChange={(e) =>
                    setForm({ ...form, buyerType: e.target.value as typeof form.buyerType })
                  }
                  className={inputCls}
                >
                  <option value="wholesaler">Wholesaler / Trader</option>
                  <option value="retailer">Retail Chain / Store</option>
                  <option value="processor">Food Processor / Mill</option>
                  <option value="exporter">Exporter</option>
                  <option value="fpo">FPO / Cooperative</option>
                  <option value="household">Direct Household / Bulk Group</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>District / City *</label>
                <input
                  required
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  placeholder="Hyderabad"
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
            </div>

            <div>
              <label className={labelCls}>Purchase Purpose</label>
              <input
                value={form.purchasePurpose}
                onChange={(e) => setForm({ ...form, purchasePurpose: e.target.value })}
                placeholder="Monthly retail sourcing, spice processing, export supply"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Preferred Crops</label>
              <input
                value={form.preferredCrops}
                onChange={(e) => setForm({ ...form, preferredCrops: e.target.value })}
                placeholder="Sona Masoori Rice, Red Chilli, Organic Turmeric"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Business / Warehouse Address (Shown in Find Buyers Directory)</label>
              <input
                value={form.fullAddress}
                onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Company Description</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <Link to="/register/farmer" className="text-sm font-medium text-[#174D32] hover:underline">
                Registering as a farmer instead?
              </Link>
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? 'Creating Buyer Profile...' : 'Complete Buyer Registration'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
