import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import {
  claimUniquePhoneAndSaveContact,
  getPrivateContact,
  saveBuyerProfile,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { INDIAN_STATES } from '../data/staticData';

export function BuyerProfilePage() {
  const { user, buyerProfile, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    displayName: '',
    businessName: '',
    buyerType: 'wholesaler' as 'wholesaler' | 'retailer' | 'processor' | 'exporter' | 'fpo' | 'household',
    district: '',
    state: 'Telangana',
    purchasePurpose: '',
    preferredCrops: '',
    bio: '',
    phone: '',
    fullAddress: '',
  });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (buyerProfile) {
      setForm((prev) => ({
        ...prev,
        displayName: buyerProfile.displayName,
        businessName: buyerProfile.businessName,
        buyerType: buyerProfile.buyerType,
        district: buyerProfile.district,
        state: buyerProfile.state,
        purchasePurpose: buyerProfile.purchasePurpose || '',
        preferredCrops: buyerProfile.preferredCrops || '',
        bio: buyerProfile.bio || '',
      }));
    }
    if (user) {
      getPrivateContact(user.uid)
        .then((c) => {
          if (c) setForm((prev) => ({ ...prev, phone: c.phone, fullAddress: c.fullAddress || '' }));
        })
        .catch(() => {});
    }
  }, [buyerProfile, user?.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await saveBuyerProfile({
        ownerId: user.uid,
        displayName: form.displayName,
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
      if (form.phone.replace(/\D/g, '').length >= 10) {
        await claimUniquePhoneAndSaveContact(user.uid, form.phone, user.email || '', form.fullAddress);
      }
      await refreshProfile();
      setStatus('Buyer profile updated.');
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Buyer Profile"
      subtitle="Manage your business details shown to all users in Find Buyers (buyer name, address, and phone number)."
    >
      <RoleGuard allowed={['buyer']} sectionName="Buyer Profile">
      <form onSubmit={handleSave} className={`${cardCls} p-6 sm:p-8 max-w-3xl space-y-5`}>
        {error && <div className="p-3 text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">{error}</div>}
        {status && <div className="p-3 text-sm text-[#174D32] bg-[#6EAA45]/10 border border-[#6EAA45]/30 rounded-lg">{status}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Contact Name</label>
            <input required value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Business Name</label>
            <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Buyer Type</label>
            <select value={form.buyerType} onChange={(e) => setForm({ ...form, buyerType: e.target.value as typeof form.buyerType })} className={inputCls}>
              <option value="wholesaler">Wholesaler</option>
              <option value="retailer">Retailer</option>
              <option value="processor">Processor</option>
              <option value="exporter">Exporter</option>
              <option value="fpo">FPO / Cooperative</option>
              <option value="household">Household / Group</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>District</label>
            <input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>State</label>
            <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls}>
              {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Mobile Number (Public Directory)</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Purchase Purpose</label>
          <input value={form.purchasePurpose} onChange={(e) => setForm({ ...form, purchasePurpose: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Preferred Crops</label>
          <input value={form.preferredCrops} onChange={(e) => setForm({ ...form, preferredCrops: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Business / Warehouse Address (Public Directory)</label>
          <input value={form.fullAddress} onChange={(e) => setForm({ ...form, fullAddress: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Business Bio</label>
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
        </div>
        <button type="submit" disabled={busy || !user} className={primaryBtnCls}>
          {busy ? 'Saving...' : 'Save Buyer Profile'}
        </button>
      </form>
      </RoleGuard>
    </DashboardLayout>
  );
}
