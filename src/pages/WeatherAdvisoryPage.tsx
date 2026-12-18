import React, { useState } from 'react';
import { CloudSun } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { useLanguage } from '../context/LanguageContext';
import { getWeatherAdvisory } from '../services/aiService';

export function WeatherAdvisoryPage() {
  const { language } = useLanguage();
  const [form, setForm] = useState({
    location: 'Vijayawada, Andhra Pradesh',
    cropName: 'Red Chilli',
    stage: 'Flowering',
    temperatureC: '33',
    humidityPercent: '72',
    rainfallMm: '4',
    windKmph: '12',
  });
  const [advisory, setAdvisory] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await getWeatherAdvisory({
        location: form.location,
        cropName: form.cropName,
        stage: form.stage,
        temperatureC: Number(form.temperatureC),
        humidityPercent: Number(form.humidityPercent),
        rainfallMm: Number(form.rainfallMm),
        windKmph: Number(form.windKmph),
        language,
      });
      setAdvisory(res.advisory);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate advisory.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Weather Advisory"
      subtitle="Enter your local weather forecast numbers to receive irrigation, spray timing, and disease-risk advice from Gemini AI."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleGenerate} className={`lg:col-span-5 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-[#E9A23B]" /> Today's Local Conditions
          </h2>
          <p className="text-xs text-[#55665B]">
            Manual weather input mode (no external paid weather key required). Enter readings from your local forecast app.
          </p>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div>
            <label className={labelCls}>Location</label>
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Crop</label>
              <input required value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Stage</label>
              <input required value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Temperature (°C)</label>
              <input type="number" value={form.temperatureC} onChange={(e) => setForm({ ...form, temperatureC: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Humidity (%)</label>
              <input type="number" min="0" max="100" value={form.humidityPercent} onChange={(e) => setForm({ ...form, humidityPercent: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Rainfall (mm)</label>
              <input type="number" min="0" value={form.rainfallMm} onChange={(e) => setForm({ ...form, rainfallMm: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Wind (km/h)</label>
              <input type="number" min="0" value={form.windKmph} onChange={(e) => setForm({ ...form, windKmph: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Preparing Advisory...' : 'Get Weather Advisory'}
          </button>
        </form>

        <div className="lg:col-span-7">
          {!advisory ? (
            <div className={`${cardCls} p-10 text-center text-sm text-[#55665B]`}>
              Enter today's temperature, humidity, expected rain, and wind speed to get safe spray timing and irrigation advice.
            </div>
          ) : (
            <div className={`${cardCls} p-6 sm:p-8`}>
              <h3 className="font-display text-lg font-bold text-[#174D32] mb-3">Actionable Farm Advisory</h3>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#17281E]">{advisory}</div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
