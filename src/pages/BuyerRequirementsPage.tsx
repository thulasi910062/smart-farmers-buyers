import React, { useEffect, useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { addBuyerRequirement, listBuyerRequirements } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type { BuyerRequirement } from '../types';

export function BuyerRequirementsPage() {
  const { user, buyerProfile } = useAuth();
  const [items, setItems] = useState<BuyerRequirement[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    cropName: '',
    quantityKg: '2000',
    maxPricePerKg: '30',
    deliveryLocation: '',
    neededByDate: '',
    notes: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setItems(await listBuyerRequirements(50).catch(() => []));
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await addBuyerRequirement(user.uid, {
        businessName: buyerProfile?.businessName || user.displayName || 'Verified Buyer',
        cropName: form.cropName,
        quantityKg: Number(form.quantityKg),
        maxPricePerKg: Number(form.maxPricePerKg),
        deliveryLocation: form.deliveryLocation,
        neededByDate: form.neededByDate,
        notes: form.notes,
        status: 'open',
      });
      setForm({ cropName: '', quantityKg: '2000', maxPricePerKg: '30', deliveryLocation: '', neededByDate: '', notes: '' });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#174D32]/12">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[#174D32] mb-1">Buyer Requirements</h1>
            <p className="text-sm text-[#55665B]">Open procurement demands posted directly by regional and nationwide buyers.</p>
          </div>
          {user && (
            <button type="button" onClick={() => setShowForm((p) => !p)} className={primaryBtnCls}>
              <Plus className="w-4 h-4" /> Post Requirement
            </button>
          )}
        </div>

        {error && <div className="mb-4 p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}

        {showForm && user && (
          <form onSubmit={handleCreate} className={`${cardCls} p-6 mb-8 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#174D32]">Post Purchase Requirement</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div><label className={labelCls}>Crop *</label><input required value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Qty (kg) *</label><input required type="number" min="1" value={form.quantityKg} onChange={(e) => setForm({ ...form, quantityKg: e.target.value })} className={`${inputCls} tabular-nums`} /></div>
              <div><label className={labelCls}>Max ₹ / kg *</label><input required type="number" step="0.5" min="1" value={form.maxPricePerKg} onChange={(e) => setForm({ ...form, maxPricePerKg: e.target.value })} className={`${inputCls} tabular-nums`} /></div>
              <div><label className={labelCls}>Delivery City *</label><input required value={form.deliveryLocation} onChange={(e) => setForm({ ...form, deliveryLocation: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Needed By *</label><input required type="date" value={form.neededByDate} onChange={(e) => setForm({ ...form, neededByDate: e.target.value })} className={inputCls} /></div>
            </div>
            <div><label className={labelCls}>Specifications</label><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} /></div>
            <button type="submit" disabled={busy} className={primaryBtnCls}>{busy ? 'Saving...' : 'Publish Requirement'}</button>
          </form>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon={<Package className="w-8 h-8" />}
            title="No buyer requirements posted yet"
            description="Sign in to post your target crop, volume, budget price, and delivery location."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {items.map((r) => (
              <div key={r.id} className={`${cardCls} p-6 space-y-2`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#6EAA45]">{r.businessName}</span>
                  <StatusText label={r.status.toUpperCase()} tone="green" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#174D32]">{r.cropName}</h2>
                <p className="text-sm font-mono text-[#17281E] tabular-nums">
                  {r.quantityKg.toLocaleString('en-IN')} kg · Up to ₹{r.maxPricePerKg}/kg
                </p>
                <p className="text-xs text-[#55665B]">Delivery: {r.deliveryLocation} · Needed by {r.neededByDate}</p>
                {r.notes && <p className="text-xs text-[#3B4E42] pt-2">{r.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
