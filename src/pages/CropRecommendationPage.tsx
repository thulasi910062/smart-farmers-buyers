import React, { useState } from 'react';
import { Leaf } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { useLanguage } from '../context/LanguageContext';
import { SOIL_TYPES } from '../data/staticData';
import { recommendCrops, type CropRecItem } from '../services/aiService';

export function CropRecommendationPage() {
  const { language, currentLangName } = useLanguage();
  const [form, setForm] = useState({
    soilType: SOIL_TYPES[0],
    location: 'Guntur, Andhra Pradesh',
    season: 'Kharif' as 'Kharif' | 'Rabi' | 'Zaid',
    waterAvailability: 'Moderate' as 'Low' | 'Moderate' | 'High',
    acres: '3',
  });
  const [results, setResults] = useState<CropRecItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await recommendCrops({
        ...form,
        acres: Number(form.acres) || 1,
        language,
      });
      setResults(res.recommendations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate crop recommendations.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Crop Recommendation"
      subtitle="Get 4 profitable, region-matched crop suggestions from Gemini AI based on your soil, season, and water supply."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className={`lg:col-span-4 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <Leaf className="w-4 h-4 text-[#6EAA45]" /> Farm Conditions
          </h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div>
            <label className={labelCls}>District & State</label>
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Soil Type</label>
            <select value={form.soilType} onChange={(e) => setForm({ ...form, soilType: e.target.value })} className={inputCls}>
              {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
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
              <label className={labelCls}>Water</label>
              <select value={form.waterAvailability} onChange={(e) => setForm({ ...form, waterAvailability: e.target.value as typeof form.waterAvailability })} className={inputCls}>
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Farm Size (Acres)</label>
            <input type="number" step="0.5" min="0.5" value={form.acres} onChange={(e) => setForm({ ...form, acres: e.target.value })} className={`${inputCls} tabular-nums`} />
          </div>
          <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Generating Recommendations...' : 'Recommend Best Crops'}
          </button>
        </form>

        <div className="lg:col-span-8">
          {results.length === 0 ? (
            <div className={`${cardCls} p-10 text-center text-sm text-[#55665B]`}>
              Fill in your location, soil, and water supply to receive AI-recommended crops in {currentLangName}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((rec, i) => (
                <div key={i} className={`${cardCls} p-6 space-y-3`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#174D32]">{rec.cropName}</h3>
                    <span className="text-xs font-semibold text-[#6EAA45]">{rec.marketDemand}</span>
                  </div>
                  <p className="text-sm text-[#45574C]">{rec.suitabilityReason}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F5F4EC] rounded-lg p-3">
                    <div><span className="text-[#55665B] block">Duration</span><strong>{rec.durationDays}</strong></div>
                    <div><span className="text-[#55665B] block">Water Need</span><strong>{rec.waterNeed}</strong></div>
                    <div><span className="text-[#55665B] block">Yield / Acre</span><strong>{rec.expectedYieldPerAcre}</strong></div>
                    <div><span className="text-[#55665B] block">Est. Cost / Acre</span><strong>{rec.estimatedCostPerAcre}</strong></div>
                  </div>
                  <p className="text-xs text-[#174D32] font-medium">Tip: {rec.keyTip}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
