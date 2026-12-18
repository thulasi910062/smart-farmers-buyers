import React, { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import { addLand, listLands, removeLand } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { SOIL_TYPES } from '../data/staticData';
import type { LandParcel } from '../types';

export function LandManagementPage() {
  const { user, authReady } = useAuth();
  const [lands, setLands] = useState<LandParcel[]>([]);
  const [form, setForm] = useState({
    name: '',
    acres: '2',
    soilType: SOIL_TYPES[0],
    waterSource: 'Borewell',
    irrigationType: 'Drip',
    district: '',
    village: '',
    soilPh: '6.8',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    const data = await listLands(user.uid).catch(() => []);
    setLands(data);
  };

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user?.uid]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await addLand(user.uid, {
        name: form.name,
        acres: Number(form.acres),
        soilType: form.soilType,
        waterSource: form.waterSource,
        irrigationType: form.irrigationType,
        district: form.district,
        village: form.village,
        soilPh: Number(form.soilPh) || 6.8,
      });
      setForm({ ...form, name: '', acres: '2', district: '', village: '' });
      await load();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    await removeLand(id);
    await load();
  };

  return (
    <DashboardLayout
      title="Land Management"
      subtitle="Register every farm plot with acreage, soil type, water source, and irrigation method."
    >
      <RoleGuard allowed={['farmer']} sectionName="Land Management">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAdd} className={`lg:col-span-5 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Land Plot
          </h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div>
            <label className={labelCls}>Plot Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="North Canal Plot" className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Acres *</label>
              <input required type="number" step="0.1" min="0.1" value={form.acres} onChange={(e) => setForm({ ...form, acres: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Soil pH</label>
              <input type="number" step="0.1" min="0" max="14" value={form.soilPh} onChange={(e) => setForm({ ...form, soilPh: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Soil Type</label>
            <select value={form.soilType} onChange={(e) => setForm({ ...form, soilType: e.target.value })} className={inputCls}>
              {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Water Source</label>
              <select value={form.waterSource} onChange={(e) => setForm({ ...form, waterSource: e.target.value })} className={inputCls}>
                <option>Borewell</option>
                <option>Canal</option>
                <option>Rainfed</option>
                <option>Farm Pond</option>
                <option>Open Well</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Irrigation</label>
              <select value={form.irrigationType} onChange={(e) => setForm({ ...form, irrigationType: e.target.value })} className={inputCls}>
                <option>Drip</option>
                <option>Sprinkler</option>
                <option>Flood / Furrow</option>
                <option>Rainfed</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Village</label>
              <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>District</label>
              <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={inputCls} />
            </div>
          </div>
          <button type="submit" disabled={busy || !user} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Saving Plot...' : 'Save Land Plot'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {lands.length === 0 ? (
            <EmptyState
              icon={<MapPin className="w-8 h-8" />}
              title="No land parcels yet"
              description="Add your first farm plot on the left to connect crops, soil reports, and harvest planning."
            />
          ) : (
            lands.map((l) => (
              <div key={l.id} className={`${cardCls} p-5 flex items-start justify-between gap-4`}>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#174D32]">{l.name}</h3>
                  <p className="text-xs text-[#55665B] mt-1">
                    {l.acres} acres · {l.soilType} · pH {l.soilPh ?? '—'}
                  </p>
                  <p className="text-xs text-[#55665B] mt-0.5">
                    {l.waterSource} · {l.irrigationType}
                    {l.village || l.district ? ` · ${[l.village, l.district].filter(Boolean).join(', ')}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(l.id)}
                  className="p-2 text-[#55665B] hover:text-[#B42318] cursor-pointer"
                  aria-label="Delete land plot"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
}
