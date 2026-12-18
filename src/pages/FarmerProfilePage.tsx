import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import {
  claimUniquePhoneAndSaveContact,
  getPrivateContact,
  saveFarmerProfile,
} from '../firebase/firestoreService';
import { uploadUserFile } from '../firebase/storageService';
import { formatReadableError } from '../firebase/errors';
import { INDIAN_STATES } from '../data/staticData';

export function FarmerProfilePage() {
  const { user, farmerProfile, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    displayName: '',
    farmName: '',
    village: '',
    district: '',
    state: 'Andhra Pradesh',
    totalAcres: '1',
    farmingMethod: 'conventional' as 'conventional' | 'organic' | 'natural' | 'integrated',
    primaryCrops: '',
    bio: '',
    phone: '',
    fullAddress: '',
  });
  const [photoUrl, setPhotoUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (farmerProfile) {
      setForm((prev) => ({
        ...prev,
        displayName: farmerProfile.displayName,
        farmName: farmerProfile.farmName,
        village: farmerProfile.village || '',
        district: farmerProfile.district,
        state: farmerProfile.state,
        totalAcres: String(farmerProfile.totalAcres),
        farmingMethod: farmerProfile.farmingMethod,
        primaryCrops: farmerProfile.primaryCrops || '',
        bio: farmerProfile.bio || '',
      }));
    }
    if (user) {
      getPrivateContact(user.uid)
        .then((c) => {
          if (c) setForm((prev) => ({ ...prev, phone: c.phone, fullAddress: c.fullAddress || '' }));
        })
        .catch(() => {});
    }
  }, [farmerProfile, user?.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await saveFarmerProfile({
        ownerId: user.uid,
        displayName: form.displayName,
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
      if (form.phone.replace(/\D/g, '').length >= 10) {
        await claimUniquePhoneAndSaveContact(user.uid, form.phone, user.email || '', form.fullAddress);
      }
      await refreshProfile();
      setStatus('Farmer profile saved to Cloud Firestore.');
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError('');
    setStatus('Uploading farm photo to Firebase Storage...');
    try {
      const url = await uploadUserFile(user.uid, 'farms', file);
      setPhotoUrl(url);
      setStatus('Farm photo uploaded successfully.');
    } catch (err) {
      setError(formatReadableError(err));
      setStatus('');
    }
  };

  return (
    <DashboardLayout
      title="Farmer Profile"
      subtitle="Update your farm card shown to all users in Find Farmers (crops, land size, address, and phone number)."
    >
      <RoleGuard allowed={['farmer']} sectionName="Farmer Profile">
      <form onSubmit={handleSave} className={`${cardCls} p-6 sm:p-8 max-w-3xl space-y-5`}>
        {error && <div className="p-3 text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">{error}</div>}
        {status && <div className="p-3 text-sm text-[#174D32] bg-[#6EAA45]/10 border border-[#6EAA45]/30 rounded-lg">{status}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Full Name</label>
            <input required value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Farm Name</label>
            <input required value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Village</label>
            <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className={inputCls} />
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
            <label className={labelCls}>Total Acres</label>
            <input type="number" step="0.1" value={form.totalAcres} onChange={(e) => setForm({ ...form, totalAcres: e.target.value })} className={`${inputCls} tabular-nums`} />
          </div>
          <div>
            <label className={labelCls}>Farming Method</label>
            <select value={form.farmingMethod} onChange={(e) => setForm({ ...form, farmingMethod: e.target.value as typeof form.farmingMethod })} className={inputCls}>
              <option value="conventional">Conventional</option>
              <option value="organic">Organic</option>
              <option value="natural">Natural Farming</option>
              <option value="integrated">Integrated</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Mobile Number (Public Directory)</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls}>Primary Crops</label>
          <input value={form.primaryCrops} onChange={(e) => setForm({ ...form, primaryCrops: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Full Farm Address (Public Directory)</label>
          <input value={form.fullAddress} onChange={(e) => setForm({ ...form, fullAddress: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Bio</label>
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Upload Farm Photo (Firebase Storage)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="text-xs text-[#55665B]" />
          {photoUrl && (
            <img src={photoUrl} alt="Uploaded farm" className="mt-3 h-32 w-48 object-cover rounded-lg border border-[#174D32]/15" />
          )}
        </div>
        <button type="submit" disabled={busy || !user} className={primaryBtnCls}>
          {busy ? 'Saving...' : 'Save Farmer Profile'}
        </button>
      </form>
      </RoleGuard>
    </DashboardLayout>
  );
}
