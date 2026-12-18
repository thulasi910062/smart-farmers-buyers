import type { Language } from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function checkAiHealth(): Promise<{ status: string; geminiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) return { status: 'error', geminiConfigured: false };
  return (await res.json()) as { status: string; geminiConfigured: boolean };
}

export function askFarmingAssistant(params: {
  message: string;
  language: Language;
  stage?: string;
  cropContext?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}) {
  return postJson<{ reply: string }>('/api/gemini/chat', params);
}

export function analyzeSoilReport(params: {
  soilType: string;
  ph: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  organicCarbon?: number;
  targetCrop?: string;
  language: Language;
}) {
  return postJson<{ analysis: string }>('/api/gemini/soil-analysis', params);
}

export interface CropRecItem {
  cropName: string;
  suitabilityReason: string;
  durationDays: string;
  waterNeed: string;
  expectedYieldPerAcre: string;
  estimatedCostPerAcre: string;
  marketDemand: string;
  keyTip: string;
}

export function recommendCrops(params: {
  soilType: string;
  location: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  waterAvailability: 'Low' | 'Moderate' | 'High';
  acres: number;
  language: Language;
}) {
  return postJson<{ recommendations: CropRecItem[] }>('/api/gemini/crop-recommend', params);
}

export interface SeedRecItem {
  varietyName: string;
  duration: string;
  seedRatePerAcre: string;
  spacing: string;
  strengths: string;
  seedTreatment: string;
  sowingTip: string;
}

export function recommendSeeds(params: {
  cropName: string;
  region: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  irrigationType: string;
  preference: 'High Yield' | 'Disease Resistant' | 'Drought Tolerant' | 'Organic / Desi';
  language: Language;
}) {
  return postJson<{ varieties: SeedRecItem[] }>('/api/gemini/seed-recommend', params);
}

export interface DiseaseDiagnosis {
  conditionName: string;
  severity: string;
  confidenceNote: string;
  visibleSymptoms: string;
  organicTreatment: string[];
  chemicalTreatment: string[];
  preventionSteps: string[];
  expertReminder: string;
}

export function detectCropDisease(params: {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  cropName?: string;
  symptoms?: string;
  language: Language;
}) {
  return postJson<DiseaseDiagnosis>('/api/gemini/disease-detect', params);
}

export function getWeatherAdvisory(params: {
  location: string;
  cropName: string;
  stage: string;
  temperatureC: number;
  humidityPercent: number;
  rainfallMm: number;
  windKmph: number;
  language: Language;
}) {
  return postJson<{ advisory: string }>('/api/gemini/weather-advisory', params);
}

export interface VoiceCommandResult {
  action:
    | 'navigate'
    | 'search_category'
    | 'switch_language'
    | 'search_marketplace'
    | 'scroll'
    | 'go_back'
    | 'read_page'
    | 'fill_field'
    | 'sign_out'
    | 'answer';
  targetPath?: string;
  categoryFilter?: string;
  switchLanguage?: Language;
  searchQuery?: string;
  scrollDirection?: 'up' | 'down' | 'top' | 'bottom';
  fieldValue?: string;
  spokenReply: string;
}

export function executeVoiceCommand(params: {
  transcript: string;
  language: Language;
  currentPath: string;
  pageSummary?: string;
  userRole?: 'guest' | 'farmer' | 'buyer' | 'admin';
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}) {
  return postJson<VoiceCommandResult>('/api/gemini/voice-command', params);
}

export function translateTexts(texts: string[], targetLanguage: Language) {
  return postJson<{ translations: string[] }>('/api/gemini/translate', {
    texts,
    targetLanguage,
  });
}
