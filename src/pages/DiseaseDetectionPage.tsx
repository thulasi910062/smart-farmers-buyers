import React, { useState } from 'react';
import { ScanLine, Upload } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls, StatusText } from '../components/UiHelpers';
import { useLanguage } from '../context/LanguageContext';
import { detectCropDisease, type DiseaseDiagnosis } from '../services/aiService';

export function DiseaseDetectionPage() {
  const { language } = useLanguage();
  const [preview, setPreview] = useState('');
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [cropName, setCropName] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [result, setResult] = useState<DiseaseDiagnosis | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }
    setError('');
    setResult(null);
    setMimeType(file.type as 'image/jpeg' | 'image/png' | 'image/webp');
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview) return;
    setBusy(true);
    setError('');
    try {
      const diag = await detectCropDisease({
        imageBase64: preview,
        mimeType,
        cropName,
        symptoms,
        language,
      });
      setResult(diag);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze leaf image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Crop Disease Detection"
      subtitle="Upload a clear daylight photograph of an affected crop leaf for multimodal Gemini AI diagnosis and safe remedy guidance."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className={`lg:col-span-5 ${cardCls} p-6 space-y-4 h-fit`}>
          <label className="block border-2 border-dashed border-[#174D32]/25 rounded-xl p-6 text-center cursor-pointer hover:border-[#6EAA45] transition-colors">
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} className="hidden" />
            {preview ? (
              <img src={preview} alt="Uploaded crop leaf preview" className="max-h-56 mx-auto rounded-lg object-contain" />
            ) : (
              <div className="py-6">
                <Upload className="w-8 h-8 text-[#6EAA45] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#174D32]">Click to upload leaf photo</p>
                <p className="text-xs text-[#55665B] mt-1">JPG, PNG, or WebP · Max 5 MB</p>
              </div>
            )}
          </label>

          <div>
            <label className={labelCls}>Crop Name (Optional)</label>
            <input value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="Tomato, Paddy, Chilli..." className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Observed Symptoms</label>
            <textarea rows={2} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="Yellow edges, brown spots, curling leaves..." className={inputCls} />
          </div>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <button type="submit" disabled={!preview || busy} className={`${primaryBtnCls} w-full`}>
            <ScanLine className="w-4 h-4" />
            {busy ? 'Inspecting Leaf Photo...' : 'Analyze Crop Disease'}
          </button>
        </form>

        <div className="lg:col-span-7">
          {!result ? (
            <div className={`${cardCls} p-10 text-center text-sm text-[#55665B]`}>
              Upload a well-lit close-up leaf photo to receive organic and preventive diagnosis from Gemini AI. Always verify heavy spraying with your local agricultural officer.
            </div>
          ) : (
            <div className={`${cardCls} p-6 sm:p-8 space-y-5`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#174D32]/10">
                <h2 className="font-display text-2xl font-bold text-[#174D32]">{result.conditionName}</h2>
                <StatusText label={`Severity: ${result.severity}`} tone={result.severity.toLowerCase().includes('high') ? 'red' : 'gold'} />
              </div>
              <p className="text-xs text-[#55665B]">{result.confidenceNote}</p>
              <div>
                <h3 className="text-xs font-bold text-[#174D32] mb-1">Visible Signs</h3>
                <p className="text-sm text-[#3B4E42]">{result.visibleSymptoms}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F5F4EC] rounded-xl p-4">
                  <h3 className="text-xs font-bold text-[#174D32] mb-2">Organic Remedies</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#17281E]">
                    {result.organicTreatment.map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                </div>
                <div className="bg-[#F5F4EC] rounded-xl p-4">
                  <h3 className="text-xs font-bold text-[#174D32] mb-2">Chemical Guidance</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#17281E]">
                    {result.chemicalTreatment.map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#174D32] mb-2">Prevention Steps</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#3B4E42]">
                  {result.preventionSteps.map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              </div>
              <p className="text-xs text-[#9A630E] bg-[#E9A23B]/10 p-3 rounded-lg">{result.expertReminder}</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
