import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { useLanguage } from '../context/LanguageContext';
import { recommendSeeds, type SeedRecItem } from '../services/aiService';

export function SeedRecommendationPage() {
  const { language } = useLanguage();
  const [form, setForm] = useState({
    cropName: 'Paddy',
    region: 'Coastal Andhra Pradesh',
    season: 'Kharif' as 'Kharif' | 'Rabi' | 'Zaid',
    irrigationType: 'Canal / Borewell',
    preference: 'High Yield' as 'High Yield' | 'Disease Resistant' | 'Drought Tolerant' | 'Organic / Desi',
  });
  const [varieties, setVarieties] = useState<SeedRecItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await recommendSeeds({ ...form, language });
      setVarieties(res.varieties || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch seed recommendations.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Seed Recommendation"
      subtitle="Find certified, region-suited seed varieties with exact seed rate, spacing, and treatment steps."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className={`lg:col-span-4 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <Sprout className="w-4 h-4 text-[#6EAA45]" /> Seed Parameters
          </h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div>
            <label className={labelCls}>Crop Name</label>
            <input required value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Region / District</label>
            <input required value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Season</label>
              <select value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value as typeof form.season })} className={inputCls}>
                <option value="Kharif">Kharif</option>
                <option value="Rabi">Rabi</option>
                <option value="Zaid">Zaid</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select value={form.preference} onChange={(e) => setForm({ ...form, preference: e.target.value as typeof form.preference })} className={inputCls}>
                <option>High Yield</option>
                <option>Disease Resistant</option>
                <option>Drought Tolerant</option>
                <option>Organic / Desi</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Irrigation Type</label>
            <input value={form.irrigationType} onChange={(e) => setForm({ ...form, irrigationType: e.target.value })} className={inputCls} />
          </div>
          <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Searching Varieties...' : 'Get Seed Varieties'}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {varieties.length === 0 ? (
            <div className={`${cardCls} p-10 text-center text-sm text-[#55665B]`}>
              Select your crop and priority to receive certified seed variety advice from Gemini AI.
            </div>
          ) : (
            varieties.map((v, i) => (
              <div key={i} className={`${cardCls} p-6 space-y-3`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#174D32]">{v.varietyName}</h3>
                  <span className="text-xs font-mono text-[#6EAA45]">{v.duration}</span>
                </div>
                <p className="text-sm text-[#45574C]">{v.strengths}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F5F4EC] rounded-lg p-3.5">
                  <div><span className="text-[#55665B] block">Seed Rate / Acre</span><strong>{v.seedRatePerAcre}</strong></div>
                  <div><span className="text-[#55665B] block">Row Spacing</span><strong>{v.spacing}</strong></div>
                  <div className="sm:col-span-2"><span className="text-[#55665B] block">Seed Treatment</span><strong>{v.seedTreatment}</strong></div>
                </div>
                <p className="text-xs text-[#174D32]">Sowing tip: {v.sowingTip}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
