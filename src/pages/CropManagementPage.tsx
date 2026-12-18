import React, { useEffect, useState } from 'react';
import { Plus, Sprout, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls, StatusText } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import { addCrop, listCrops, listLands, removeCrop, updateCropStage } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type { CropRecord, CropStage, LandParcel } from '../types';

const STAGES: { value: CropStage; label: string }[] = [
  { value: 'land_prep', label: 'Land Prep' },
  { value: 'sowing', label: 'Sowing' },
  { value: 'vegetative', label: 'Vegetative' },
  { value: 'flowering', label: 'Flowering' },
  { value: 'fruiting', label: 'Fruiting / Grain' },
  { value: 'harvesting', label: 'Harvesting' },
  { value: 'post_harvest', label: 'Post-Harvest' },
  { value: 'sold', label: 'Sold' },
];

export function CropManagementPage() {
  const { user, authReady } = useAuth();
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [lands, setLands] = useState<LandParcel[]>([]);
  const [form, setForm] = useState({
    landId: '',
    cropName: '',
    variety: '',
    stage: 'sowing' as CropStage,
    sowingDate: new Date().toISOString().slice(0, 10),
    expectedHarvestDate: '',
    areaAcres: '1',
    expectedYieldKg: '1500',
    healthStatus: 'healthy' as CropRecord['healthStatus'],
    notes: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    const [c, l] = await Promise.all([
      listCrops(user.uid).catch(() => []),
      listLands(user.uid).catch(() => []),
    ]);
    setCrops(c);
    setLands(l);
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
      await addCrop(user.uid, {
        ...form,
        areaAcres: Number(form.areaAcres),
        expectedYieldKg: Number(form.expectedYieldKg) || 0,
      });
      setForm({ ...form, cropName: '', variety: '', notes: '' });
      await load();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Crop Management"
      subtitle="Track sowing dates, growth stages, crop health status, and expected harvest yields."
    >
      <RoleGuard allowed={['farmer']} sectionName="Crop Management">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAdd} className={`lg:col-span-5 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Active Crop
          </h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Crop Name *</label>
              <input required value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} placeholder="Paddy" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Variety</label>
              <input value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} placeholder="BPT 5204" className={inputCls} />
            </div>
          </div>
          {lands.length > 0 && (
            <div>
              <label className={labelCls}>Land Plot</label>
              <select value={form.landId} onChange={(e) => setForm({ ...form, landId: e.target.value })} className={inputCls}>
                <option value="">Select plot (optional)</option>
                {lands.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.acres} ac)</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Area (Acres) *</label>
              <input required type="number" step="0.1" min="0.1" value={form.areaAcres} onChange={(e) => setForm({ ...form, areaAcres: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Est. Yield (kg)</label>
              <input type="number" value={form.expectedYieldKg} onChange={(e) => setForm({ ...form, expectedYieldKg: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Sowing Date *</label>
              <input required type="date" value={form.sowingDate} onChange={(e) => setForm({ ...form, sowingDate: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Expected Harvest *</label>
              <input required type="date" value={form.expectedHarvestDate} onChange={(e) => setForm({ ...form, expectedHarvestDate: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Stage</label>
              <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as CropStage })} className={inputCls}>
                {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Health</label>
              <select value={form.healthStatus} onChange={(e) => setForm({ ...form, healthStatus: e.target.value as CropRecord['healthStatus'] })} className={inputCls}>
                <option value="healthy">Healthy</option>
                <option value="watch">Watch</option>
                <option value="needs_attention">Needs Attention</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Field Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
          </div>
          <button type="submit" disabled={busy || !user} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Saving Crop...' : 'Save Crop Record'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {crops.length === 0 ? (
            <EmptyState
              icon={<Sprout className="w-8 h-8" />}
              title="No crops added yet"
              description="Log your active season crops to monitor growth milestones, calendar dates, and expected harvest."
            />
          ) : (
            crops.map((c) => (
              <div key={c.id} className={`${cardCls} p-5 space-y-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#174D32]">
                      {c.cropName} {c.variety ? `· ${c.variety}` : ''}
                    </h3>
                    <p className="text-xs text-[#55665B]">
                      {c.areaAcres} acres · Sown {c.sowingDate} · Harvest {c.expectedHarvestDate}
                      {c.expectedYieldKg ? ` · Est. ${c.expectedYieldKg.toLocaleString('en-IN')} kg` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusText
                      label={c.healthStatus.replace('_', ' ')}
                      tone={c.healthStatus === 'healthy' ? 'green' : c.healthStatus === 'watch' ? 'gold' : 'red'}
                    />
                    <button
                      type="button"
                      onClick={() => c.id && removeCrop(c.id).then(load)}
                      className="p-1.5 text-[#55665B] hover:text-[#B42318] cursor-pointer"
                      aria-label="Delete crop"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#174D32]/10">
                  <label className="text-xs font-semibold text-[#55665B]">Update stage:</label>
                  <select
                    value={c.stage}
                    onChange={(e) => c.id && updateCropStage(c.id, { stage: e.target.value as CropStage }).then(load)}
                    className="text-xs px-2.5 py-1.5 border border-[#174D32]/20 rounded-md bg-white"
                  >
                    {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
}
