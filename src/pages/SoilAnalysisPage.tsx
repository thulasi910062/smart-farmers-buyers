import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TestTube2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SOIL_TYPES } from '../data/staticData';
import { addSoilReport, listSoilReports } from '../firebase/firestoreService';
import { analyzeSoilReport } from '../services/aiService';
import type { SoilReport } from '../types';

export function SoilAnalysisPage() {
  const { user, authReady } = useAuth();
  const { language } = useLanguage();
  const [form, setForm] = useState({
    landName: 'Main Plot',
    soilType: SOIL_TYPES[0],
    ph: '6.8',
    nitrogen: '240',
    phosphorus: '32',
    potassium: '190',
    organicCarbon: '0.6',
    targetCrop: 'Paddy',
    testedDate: new Date().toISOString().slice(0, 10),
  });
  const [analysis, setAnalysis] = useState('');
  const [history, setHistory] = useState<SoilReport[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && user) {
      listSoilReports(user.uid).then(setHistory).catch(() => {});
    }
  }, [authReady, user?.uid]);

  const chartData = [
    { name: 'Nitrogen (N)', value: Number(form.nitrogen) || 0 },
    { name: 'Phosphorus (P)', value: Number(form.phosphorus) || 0 },
    { name: 'Potassium (K)', value: Number(form.potassium) || 0 },
  ];

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setAnalysis('');
    try {
      const res = await analyzeSoilReport({
        soilType: form.soilType,
        ph: Number(form.ph),
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        organicCarbon: Number(form.organicCarbon) || undefined,
        targetCrop: form.targetCrop,
        language,
      });
      setAnalysis(res.analysis);
      if (user) {
        await addSoilReport(user.uid, {
          landName: form.landName,
          soilType: form.soilType,
          ph: Number(form.ph),
          nitrogen: Number(form.nitrogen),
          phosphorus: Number(form.phosphorus),
          potassium: Number(form.potassium),
          organicCarbon: Number(form.organicCarbon) || 0,
          aiSummary: res.analysis.slice(0, 3900),
          testedDate: form.testedDate,
        }).catch(() => {});
        setHistory(await listSoilReports(user.uid).catch(() => []));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze soil report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Soil Analysis"
      subtitle="Enter your soil lab pH, Organic Carbon, and NPK numbers for an easy-to-follow Gemini AI action plan."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className={`lg:col-span-5 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <TestTube2 className="w-4 h-4 text-[#6EAA45]" /> Soil Test Values
          </h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Plot Name</label>
              <input value={form.landName} onChange={(e) => setForm({ ...form, landName: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Test Date</label>
              <input type="date" value={form.testedDate} onChange={(e) => setForm({ ...form, testedDate: e.target.value })} className={inputCls} />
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
              <label className={labelCls}>pH Level (0–14)</label>
              <input required type="number" step="0.1" min="0" max="14" value={form.ph} onChange={(e) => setForm({ ...form, ph: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Organic Carbon (%)</label>
              <input type="number" step="0.1" min="0" max="15" value={form.organicCarbon} onChange={(e) => setForm({ ...form, organicCarbon: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>N (kg/ha)</label>
              <input required type="number" value={form.nitrogen} onChange={(e) => setForm({ ...form, nitrogen: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>P (kg/ha)</label>
              <input required type="number" value={form.phosphorus} onChange={(e) => setForm({ ...form, phosphorus: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>K (kg/ha)</label>
              <input required type="number" value={form.potassium} onChange={(e) => setForm({ ...form, potassium: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Target Crop</label>
            <input value={form.targetCrop} onChange={(e) => setForm({ ...form, targetCrop: e.target.value })} placeholder="Paddy, Cotton, Chilli..." className={inputCls} />
          </div>
          <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Analyzing with Gemini AI...' : 'Explain Soil Report'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div className={`${cardCls} p-6`}>
            <h3 className="font-display text-sm font-bold text-[#174D32] mb-4">NPK Nutrient Profile (kg/ha)</h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#6EAA45" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {analysis && (
            <div className={`${cardCls} p-6`}>
              <h3 className="font-display text-base font-bold text-[#174D32] mb-3">AI Soil Report Explanation</h3>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#17281E]">{analysis}</div>
            </div>
          )}

          {history.length > 0 && (
            <div className={`${cardCls} p-6`}>
              <h3 className="font-display text-base font-bold text-[#174D32] mb-3">Saved Soil Reports</h3>
              <div className="divide-y divide-[#174D32]/10 text-sm">
                {history.map((r) => (
                  <div key={r.id} className="py-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#174D32]">{r.landName || r.soilType}</span>
                      <span className="font-mono text-xs text-[#55665B]">{r.testedDate}</span>
                    </div>
                    <p className="text-xs text-[#55665B] mt-0.5 tabular-nums">
                      pH {r.ph} · N {r.nitrogen} · P {r.phosphorus} · K {r.potassium}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
