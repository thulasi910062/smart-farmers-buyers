import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '10mb' }));

const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || '';

const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const MODEL = 'gemini-helium';

function ensureAi(res: Response): GoogleGenAI | null {
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini AI is not configured yet on the server. Add GEMINI_API_KEY in Settings > Secrets (or Vercel Environment Variables) to enable live AI responses.',
      code: 'GEMINI_NOT_CONFIGURED',
    });
    return null;
  }
  return ai;
}

const SUPPORTED_LANGS = ['en', 'te', 'hi', 'ta', 'kn', 'ml'] as const;
const langSchema = z.enum(SUPPORTED_LANGS).default('en');

const LANG_NAMES: Record<string, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
};

function languageInstruction(lang: string): string {
  if (lang === 'en') {
    return 'Respond clearly in plain, practical English suitable for Indian farmers.';
  }
  const label = LANG_NAMES[lang] || 'English';
  return `Respond clearly in natural, easy-to-understand ${label} suitable for Indian farmers. Keep technical fertilizer or chemical names easy to read alongside local script when helpful.`;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI quota limit reached. Please try again in a moment.' };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY configuration in Settings > Secrets.',
    };
  }
  return { status: 500, message: `AI service error: ${msg.slice(0, 220)}` };
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

// Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(ai),
    timestamp: new Date().toISOString(),
  });
});

// 1. AI Farming Assistant & Voice Assistant Chat
const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  language: langSchema,
  stage: z.string().max(120).optional(),
  cropContext: z.string().max(400).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      }),
    )
    .max(12)
    .optional(),
});

app.post('/api/gemini/chat', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid farming question.' });
    return;
  }

  const { message, language, stage, cropContext, history } = parsed.data;
  const transcript = (history ?? [])
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Farmer' : 'Advisor'}: ${h.text}`)
    .join('\n');

  const prompt = [
    stage ? `Current Cultivation Stage: ${stage}` : '',
    cropContext ? `Farmer Context: ${cropContext}` : '',
    transcript ? `Recent Conversation:\n${transcript}` : '',
    `Farmer Question: ${message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction: `You are SMART FARMER, a trusted practical agronomist helping farmers in India (especially Andhra Pradesh, Telangana, and nationwide). ${languageInstruction(language)} Give clear, step-by-step, safe advice covering soil health, water, fertilizers, organic pest prevention, and direct market readiness. Keep answers focused, well-structured with short paragraphs or numbered steps, and avoid markdown fluff or robotic disclaimers.`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({
      reply: interaction.output_text?.trim() || 'I could not generate an answer. Please try again.',
    });
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2. Soil Report Explanation
const soilSchema = z.object({
  soilType: z.string().min(1).max(80),
  ph: z.number().min(0).max(14),
  nitrogen: z.number().min(0).max(10000),
  phosphorus: z.number().min(0).max(10000),
  potassium: z.number().min(0).max(10000),
  organicCarbon: z.number().min(0).max(20).optional(),
  targetCrop: z.string().max(100).optional(),
  language: langSchema,
});

app.post('/api/gemini/soil-analysis', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = soilSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid soil test values provided.' });
    return;
  }

  const d = parsed.data;
  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: `Analyze this soil test report for an Indian farm:
- Soil Type: ${d.soilType}
- pH Level: ${d.ph}
- Available Nitrogen (N): ${d.nitrogen} kg/ha
- Available Phosphorus (P): ${d.phosphorus} kg/ha
- Available Potassium (K): ${d.potassium} kg/ha
- Organic Carbon: ${d.organicCarbon ?? 'Not provided'}%
- Intended Crop: ${d.targetCrop || 'General / Recommend suitable crops'}

Provide:
1. Simple explanation of what the pH and NPK levels mean (Low / Medium / High).
2. Practical corrective amendments (FYM, vermicompost, lime/gypsum, neem cake).
3. Balanced fertilizer schedule per acre.
4. Best suited crops for this soil profile.`,
      system_instruction: `You are an expert Indian soil scientist and agronomist for SMART FARMER. ${languageInstruction(d.language)} Use plain actionable language that a farmer can immediately apply before sowing.`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({ analysis: interaction.output_text?.trim() || '' });
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. Crop Recommendation (Structured JSON)
const cropRecSchema = z.object({
  soilType: z.string().min(1).max(80),
  location: z.string().min(2).max(120),
  season: z.enum(['Kharif', 'Rabi', 'Zaid']),
  waterAvailability: z.enum(['Low', 'Moderate', 'High']),
  acres: z.number().min(0.1).max(10000),
  language: langSchema,
});

app.post('/api/gemini/crop-recommend', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = cropRecSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all crop recommendation fields.' });
    return;
  }

  const d = parsed.data;
  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: `Recommend 4 suitable profitable crops for:
Location: ${d.location}
Soil Type: ${d.soilType}
Season: ${d.season}
Water Availability: ${d.waterAvailability}
Farm Size: ${d.acres} acres`,
      system_instruction: `You are an agricultural economist and agronomist for SMART FARMER. ${languageInstruction(d.language)} Return realistic, region-appropriate Indian crop options with clear water needs, duration, expected yield per acre, estimated cost vs market potential, and practical advice.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  cropName: { type: 'string' },
                  suitabilityReason: { type: 'string' },
                  durationDays: { type: 'string' },
                  waterNeed: { type: 'string' },
                  expectedYieldPerAcre: { type: 'string' },
                  estimatedCostPerAcre: { type: 'string' },
                  marketDemand: { type: 'string' },
                  keyTip: { type: 'string' },
                },
                required: [
                  'cropName',
                  'suitabilityReason',
                  'durationDays',
                  'waterNeed',
                  'expectedYieldPerAcre',
                  'estimatedCostPerAcre',
                  'marketDemand',
                  'keyTip',
                ],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, { recommendations: [] });
    res.json(data);
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 4. Seed Recommendation (Structured JSON)
const seedRecSchema = z.object({
  cropName: z.string().min(2).max(100),
  region: z.string().min(2).max(120),
  season: z.enum(['Kharif', 'Rabi', 'Zaid']),
  irrigationType: z.string().min(2).max(80),
  preference: z.enum(['High Yield', 'Disease Resistant', 'Drought Tolerant', 'Organic / Desi']),
  language: langSchema,
});

app.post('/api/gemini/seed-recommend', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = seedRecSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all seed recommendation fields.' });
    return;
  }

  const d = parsed.data;
  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: `Recommend 4 certified/popular seed varieties for Indian farming:
Crop: ${d.cropName}
Region: ${d.region}
Season: ${d.season}
Irrigation: ${d.irrigationType}
Farmer Priority: ${d.preference}
Include sowing seed rate per acre, seed treatment advice, and spacing.`,
      system_instruction: `You are a certified seed specialist for SMART FARMER. ${languageInstruction(d.language)} Recommend reliable, government-research or ICAR/state-university varieties widely used in India.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            varieties: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  varietyName: { type: 'string' },
                  duration: { type: 'string' },
                  seedRatePerAcre: { type: 'string' },
                  spacing: { type: 'string' },
                  strengths: { type: 'string' },
                  seedTreatment: { type: 'string' },
                  sowingTip: { type: 'string' },
                },
                required: [
                  'varietyName',
                  'duration',
                  'seedRatePerAcre',
                  'spacing',
                  'strengths',
                  'seedTreatment',
                  'sowingTip',
                ],
              },
            },
          },
          required: ['varieties'],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, { varieties: [] });
    res.json(data);
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 5. Crop Disease Detection (Multimodal Image Analysis)
const diseaseSchema = z.object({
  imageBase64: z.string().min(100).max(8000000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  cropName: z.string().max(100).optional(),
  symptoms: z.string().max(500).optional(),
  language: langSchema,
});

app.post('/api/gemini/disease-detect', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = diseaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please upload a valid JPG, PNG, or WebP crop leaf image.' });
    return;
  }

  const d = parsed.data;
  const cleanBase64 = d.imageBase64.replace(/^data:image\/\w+;base64,/, '');

  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: [
        {
          type: 'image',
          mime_type: d.mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: `Inspect this crop leaf/plant photograph for diseases, pests, or nutrient deficiency.
Crop (if specified): ${d.cropName || 'Unknown'}
Farmer notes: ${d.symptoms || 'None'}
Identify the most likely issue, confidence note, severity level, visible signs, organic remedies, safe chemical control guidance (if needed), and prevention steps. Remind the farmer that lab/agronomist confirmation is recommended before heavy spraying.`,
        },
      ],
      system_instruction: `You are an agricultural plant pathologist for SMART FARMER. ${languageInstruction(d.language)} Be honest if the photo is blurry or not a plant leaf.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            conditionName: { type: 'string' },
            severity: { type: 'string' },
            confidenceNote: { type: 'string' },
            visibleSymptoms: { type: 'string' },
            organicTreatment: { type: 'array', items: { type: 'string' } },
            chemicalTreatment: { type: 'array', items: { type: 'string' } },
            preventionSteps: { type: 'array', items: { type: 'string' } },
            expertReminder: { type: 'string' },
          },
          required: [
            'conditionName',
            'severity',
            'confidenceNote',
            'visibleSymptoms',
            'organicTreatment',
            'chemicalTreatment',
            'preventionSteps',
            'expertReminder',
          ],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, null);
    if (!data) {
      res.status(502).json({ error: 'Could not interpret the image diagnosis. Please try a clearer photo.' });
      return;
    }
    res.json(data);
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 6. Weather-based Farming Advisory
const weatherSchema = z.object({
  location: z.string().min(2).max(120),
  cropName: z.string().min(2).max(100),
  stage: z.string().min(2).max(80),
  temperatureC: z.number().min(-10).max(55),
  humidityPercent: z.number().min(0).max(100),
  rainfallMm: z.number().min(0).max(500),
  windKmph: z.number().min(0).max(200),
  language: langSchema,
});

app.post('/api/gemini/weather-advisory', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = weatherSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid weather parameters provided.' });
    return;
  }

  const d = parsed.data;
  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: `Generate a practical weather advisory for today's farm work:
Location: ${d.location}
Crop: ${d.cropName} (Stage: ${d.stage})
Temperature: ${d.temperatureC}°C
Humidity: ${d.humidityPercent}%
Expected Rainfall: ${d.rainfallMm} mm
Wind Speed: ${d.windKmph} km/h

Cover irrigation adjustment, safe pesticide/fertilizer spray timing, fungal/pest risk alert, and harvest/storage protection.`,
      system_instruction: `You are a practical agrometeorology advisor for SMART FARMER. ${languageInstruction(d.language)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({ advisory: interaction.output_text?.trim() || '' });
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 7. Alexa-Style Conversational Voice Assistant & Category Finder
const voiceCmdSchema = z.object({
  transcript: z.string().min(1).max(1000),
  language: langSchema,
  currentPath: z.string().max(160).default('/'),
  pageSummary: z.string().max(600).optional(),
  userRole: z.enum(['guest', 'farmer', 'buyer', 'admin']).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      }),
    )
    .max(12)
    .optional(),
});

const ROUTE_CATALOG = `
Public Directories & Categories (visible to ALL users):
- /marketplace : Marketplace (crop listings across categories: grains, vegetables, spices, fruits, pulses, oilseeds, commercial)
- /marketplace?category=grains : Grains & Rice listings
- /marketplace?category=vegetables : Vegetables listings
- /marketplace?category=spices : Spices (Chilli, Turmeric, etc.) listings
- /marketplace?category=fruits : Fruits listings
- /marketplace?category=pulses : Pulses / Dal listings
- /marketplace?category=oilseeds : Oilseeds listings
- /marketplace?category=commercial : Commercial crops (Cotton, Sugarcane, etc.)
- /marketplace?upcoming=1 : Upcoming Harvest listings
- /find-farmers : Find Farmers directory (shows crops, land size in acres, address, phone number, and direct order/agreement button)
- /find-buyers : Find Buyers directory (shows buyer name, business, address, phone number, preferred crops)
- /buyer-requirements : Buyer Requirements board
- /price-comparison : Price Comparison & transport calculator

Trade, Legal Agreements & Communication:
- /agreements : Digital Legal Agreements
- /payments : Advance Payments ledger
- /orders : Orders & delivery tracking
- /video-calls : Video Calling & crop inspections
- /notifications : Notifications inbox

AI Farming & Agronomy Tools:
- /ai/guide : 18-Stage AI Farming Guide
- /ai/soil-analysis : Soil Analysis
- /ai/crop-recommendation : Crop Recommendation
- /ai/seed-recommendation : Seed Recommendation
- /ai/disease-detection : Crop Disease Detection (leaf photo scan)
- /ai/weather-advisory : Weather Advisory
- /voice-assistant : Full Voice Assistant page

Private Role-Specific Dashboards:
- /farmer/dashboard : Farmer Dashboard (farmers only)
- /farmer/profile : Farmer Profile (farmers only)
- /farmer/land : Land Management (farmers only)
- /farmer/crops : Crop Management (farmers only)
- /farmer/expenses : Farm Expense Tracking (farmers only)
- /farmer/calendar : Crop Calendar (farmers only)
- /farmer/harvest-planning : Harvest Planning (farmers only)
- /buyer/dashboard : Buyer Dashboard (buyers only)
- /buyer/profile : Buyer Profile (buyers only)
- /admin/dashboard : Admin Dashboard (admins only)

General Pages:
- / : Home page
- /about : About Us
- /login : Login / Sign In
- /register/farmer : Farmer Registration
- /register/buyer : Buyer Registration
- /contact : Contact Us
`;

app.post('/api/gemini/voice-command', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = voiceCmdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid voice command input.' });
    return;
  }

  const { transcript, language, currentPath, pageSummary, userRole, history } = parsed.data;
  const targetLangName = LANG_NAMES[language] || 'English';
  const conversationText = (history ?? [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    .join('\n');

  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: `Current page: ${currentPath}
Current page context: ${pageSummary || 'SMART FARMER web app'}
User role: ${userRole || 'guest'}
User language setting: ${targetLangName} (${language})
${conversationText ? `Recent conversation:\n${conversationText}\n` : ''}
User latest message: "${transcript}"

Available routes & categories:
${ROUTE_CATALOG}

Choose the BEST action:
- "search_category": user wants to browse/find a crop category on the marketplace. Set categoryFilter to ONE of: grains, vegetables, spices, fruits, pulses, oilseeds, commercial. Set targetPath to "/marketplace?category=<categoryFilter>".
- "search_marketplace": user asks to buy/find/search a specific crop name (e.g. tomato, paddy, chilli, turmeric). Set searchQuery to crop name in English, targetPath to "/marketplace".
- "navigate": user wants to open/go to/show a specific page or directory (e.g. find farmers, find buyers, agreements, payments, orders, soil analysis, disease detection, price comparison, dashboard). Set targetPath strictly from Available routes (for dashboard: choose /farmer/dashboard for farmer, /buyer/dashboard for buyer, /admin/dashboard for admin, or /login for guest).
- "switch_language": user wants to change website language (set switchLanguage to one of: en, te, hi, ta, kn, ml).
- "scroll": user wants to scroll up/down/top/bottom (set scrollDirection).
- "go_back": user says go back / previous page.
- "read_page": ONLY when the user explicitly asks to read aloud the text on the screen. NEVER pick read_page for general questions, "help me", or "explain"!
- "fill_field": user wants to type/dictate text or a number into the currently selected form box (e.g. "type Ramesh", "enter Guntur", "write 500"). Put ONLY the value into "fieldValue".
- "sign_out": user explicitly asks to log out / sign out.
- "answer": user is asking a question, chatting, greeting, asking what categories exist, asking how to order from a farmer, asking farming advice, or continuing a multi-turn conversation. Reply naturally and helpfully in 2-4 warm spoken sentences in ${targetLangName}, mentioning relevant categories or offering to open them!

Always write "spokenReply" in natural conversational ${targetLangName} as a real voice assistant that communicates back-and-forth (do NOT just repeat a page paragraph).`,
      system_instruction: `You are the friendly conversational voice assistant for SMART FARMER (like Alexa for Indian farmers and buyers). You hold natural two-way conversations, answer questions directly, help users discover visible categories (grains, vegetables, spices, fruits, pulses, oilseeds, commercial, Find Farmers, Find Buyers, AI Tools, Agreements, Advance Payments), and navigate on demand. ${languageInstruction(language)} Respond strictly with the requested JSON schema.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: [
                'navigate',
                'search_category',
                'switch_language',
                'search_marketplace',
                'scroll',
                'go_back',
                'read_page',
                'fill_field',
                'sign_out',
                'answer',
              ],
            },
            targetPath: { type: 'string' },
            categoryFilter: { type: 'string' },
            switchLanguage: { type: 'string' },
            searchQuery: { type: 'string' },
            scrollDirection: { type: 'string' },
            fieldValue: { type: 'string' },
            spokenReply: { type: 'string' },
          },
          required: ['action', 'spokenReply'],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, {
      action: 'answer',
      spokenReply: 'I heard you! You can ask me about crops, find farmers or buyers, browse categories like grains, vegetables, and spices, or ask any farming question.',
    });
    res.json(data);
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 8. Dynamic Text Translator for Full Site, Forms & Guide Content
const translateSchema = z.object({
  texts: z.array(z.string().max(1500)).min(1).max(80),
  targetLanguage: langSchema,
});

app.post('/api/gemini/translate', async (req: Request, res: Response) => {
  const client = ensureAi(res);
  if (!client) return;

  const parsed = translateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid translation request.' });
    return;
  }

  const { texts, targetLanguage } = parsed.data;
  if (targetLanguage === 'en') {
    res.json({ translations: texts });
    return;
  }

  const targetName = LANG_NAMES[targetLanguage] || 'Telugu';
  try {
    const interaction = await client.interactions.create({
      model: MODEL,
      input: `Translate each string in the following JSON array into natural, accurate, farmer-friendly ${targetName}. Keep numbers, units (kg, km, pH, ₹), and brand names intact. Return strictly a JSON object with a "translations" array of the exact same length.\n\n${JSON.stringify(texts)}`,
      system_instruction: `You are a professional Indian agricultural translator. Return only translated strings in ${targetName}.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            translations: { type: 'array', items: { type: 'string' } },
          },
          required: ['translations'],
        },
      },
    });
    const data = safeParseJson(interaction.output_text, { translations: texts });
    res.json(data);
  } catch (err) {
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Real-Time WebRTC Video Call Signaling Server (Room-Isolated)
interface SignalPeer {
  ws: WebSocket;
  peerId: string;
  roomCode: string;
  name: string;
  role: string;
  audioOn: boolean;
  videoOn: boolean;
  isAlive: boolean;
}

const videoRooms = new Map<string, Map<string, SignalPeer>>();

function sanitizeRoomCode(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(roomCode: string, payload: Record<string, unknown>, excludePeerId?: string) {
  const room = videoRooms.get(roomCode);
  if (!room) return;
  room.forEach((peer, id) => {
    if (excludePeerId && id === excludePeerId) return;
    sendJson(peer.ws, payload);
  });
}

function removePeerFromRoom(peer: SignalPeer) {
  const room = videoRooms.get(peer.roomCode);
  if (!room) return;
  if (room.get(peer.peerId) === peer) {
    room.delete(peer.peerId);
    broadcastToRoom(peer.roomCode, { type: 'peer:left', peerId: peer.peerId });
  }
  if (room.size === 0) {
    videoRooms.delete(peer.roomCode);
  }
}

function attachVideoSignalingServer(server: http.Server) {
  const wss = new WebSocketServer({ server, path: '/ws/video' });

  const heartbeat = setInterval(() => {
    wss.clients.forEach((client) => {
      const sock = client as WebSocket & { isAlive?: boolean };
      if (sock.isAlive === false) {
        sock.terminate();
        return;
      }
      sock.isAlive = false;
      sock.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  wss.on('connection', (socket) => {
    const ws = socket as WebSocket & { isAlive?: boolean };
    ws.isAlive = true;
    let currentPeer: SignalPeer | null = null;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawData)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:join') {
        const roomCode = sanitizeRoomCode(msg.roomCode);
        const peerId = String(msg.peerId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
        if (!roomCode || !peerId) return;

        // Clean up previous room membership if rejoining
        if (currentPeer) removePeerFromRoom(currentPeer);

        let room = videoRooms.get(roomCode);
        if (!room) {
          room = new Map<string, SignalPeer>();
          videoRooms.set(roomCode, room);
        }

        // Cap room at 6 participants for reliable mesh WebRTC performance
        if (!room.has(peerId) && room.size >= 6) {
          sendJson(ws, { type: 'room:error', message: 'Call room is full (max 6 participants).' });
          return;
        }

        const existingPeers = Array.from(room.values())
          .filter((p) => p.peerId !== peerId)
          .map((p) => ({
            peerId: p.peerId,
            name: p.name,
            role: p.role,
            audioOn: p.audioOn,
            videoOn: p.videoOn,
          }));

        const peer: SignalPeer = {
          ws,
          peerId,
          roomCode,
          name: String(msg.name || 'User').trim().slice(0, 60) || 'User',
          role: String(msg.role || 'guest').trim().slice(0, 20) || 'guest',
          audioOn: msg.audioOn !== false,
          videoOn: msg.videoOn !== false,
          isAlive: true,
        };

        currentPeer = peer;
        room.set(peerId, peer);

        sendJson(ws, { type: 'room:joined', selfId: peerId, roomCode, peers: existingPeers });
        broadcastToRoom(
          roomCode,
          {
            type: 'peer:joined',
            peer: {
              peerId: peer.peerId,
              name: peer.name,
              role: peer.role,
              audioOn: peer.audioOn,
              videoOn: peer.videoOn,
            },
          },
          peerId,
        );
        return;
      }

      if (!currentPeer) return;

      if (type === 'rtc:offer' || type === 'rtc:answer' || type === 'rtc:ice') {
        const to = String(msg.to || '');
        const room = videoRooms.get(currentPeer.roomCode);
        const target = room?.get(to);
        if (!target) return;
        sendJson(target.ws, {
          type,
          from: currentPeer.peerId,
          fromMeta: {
            peerId: currentPeer.peerId,
            name: currentPeer.name,
            role: currentPeer.role,
            audioOn: currentPeer.audioOn,
            videoOn: currentPeer.videoOn,
          },
          ...(type === 'rtc:ice' ? { candidate: msg.candidate } : { sdp: msg.sdp }),
        });
        return;
      }

      if (type === 'media:state') {
        currentPeer.audioOn = Boolean(msg.audioOn);
        currentPeer.videoOn = Boolean(msg.videoOn);
        broadcastToRoom(
          currentPeer.roomCode,
          {
            type: 'media:state',
            peerId: currentPeer.peerId,
            audioOn: currentPeer.audioOn,
            videoOn: currentPeer.videoOn,
          },
          currentPeer.peerId,
        );
        return;
      }

      if (type === 'room:chat') {
        const id = String(msg.id || '').slice(0, 64);
        const text = String(msg.text || '').trim().slice(0, 600);
        if (!id || !text) return;
        broadcastToRoom(currentPeer.roomCode, {
          type: 'room:chat',
          id,
          peerId: currentPeer.peerId,
          name: currentPeer.name,
          role: currentPeer.role,
          text,
          timestamp: Date.now(),
        });
        return;
      }

      if (type === 'room:leave') {
        removePeerFromRoom(currentPeer);
        currentPeer = null;
      }
    });

    ws.on('close', () => {
      if (currentPeer) {
        removePeerFromRoom(currentPeer);
        currentPeer = null;
      }
    });
  });
}

// Vite dev middleware or static production serving
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use('/src/assets', express.static(path.join(distPath, 'src/assets')));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);
  attachVideoSignalingServer(server);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART FARMER server running on http://localhost:${PORT} (WebRTC signaling at /ws/video)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SMART FARMER server:', err);
  process.exit(1);
});
