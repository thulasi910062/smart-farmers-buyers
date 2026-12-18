import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Keyboard,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getSpeechLocale, LANGUAGE_OPTIONS } from '../i18n/translations';
import { executeVoiceCommand } from '../services/aiService';
import { updateUserLanguage } from '../firebase/firestoreService';
import type { Language } from '../types';

type VoiceState = 'idle' | 'wake' | 'listening' | 'thinking' | 'speaking';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface RecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: (event: SpeechRecognitionResultEvent) => void;
  onerror: (event: { error?: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

function getSpeechRecognitionCtor(): (new () => RecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => RecognitionInstance;
    webkitSpeechRecognition?: new () => RecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function setReactInputValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) {
    setter.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function describeElement(el: HTMLInputElement | HTMLTextAreaElement | null): string {
  if (!el) return '';
  const id = el.getAttribute('id');
  if (id) {
    const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent?.trim();
    if (lbl) return lbl.replace(/\*$/, '').trim();
  }
  const prevLabel = el.previousElementSibling?.textContent?.trim();
  if (prevLabel && prevLabel.length < 60) return prevLabel.replace(/\*$/, '').trim();
  const ph = el.getAttribute('placeholder')?.trim();
  if (ph) return ph;
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria;
  return 'form box';
}

const WAKE_PHRASES = [
  'hey smart farmer',
  'ok smart farmer',
  'okay smart farmer',
  'smart farmer',
  'hey farmer',
  'alexa',
  'హే స్మార్ట్ ఫార్మర్',
  'స్మార్ట్ ఫార్మర్',
  'हे स्मार्ट फार्मर',
  'स्मार्ट फार्मर',
  'ஹே ஸ்மார்ட் பார்மர்',
  'ஸ்மார்ட் பார்மர்',
  'ಹೇ ಸ್ಮಾರ್ಟ್ ಫಾರ್ಮರ್',
  'ಸ್ಮಾರ್ಟ್ ಫಾರ್ಮರ್',
  'ഹേ സ്മാർട്ട് ഫാർമർ',
  'സ്മാർട്ട് ഫാർമർ',
];

function extractAfterWake(text: string): { woke: boolean; command: string } {
  const lower = text.toLowerCase().trim();
  for (const phrase of WAKE_PHRASES) {
    const idx = lower.indexOf(phrase);
    if (idx !== -1) {
      const rest = text.slice(idx + phrase.length).replace(/^[,.\s!?-]+/, '').trim();
      return { woke: true, command: rest };
    }
  }
  return { woke: false, command: '' };
}

function playActivationChime(freq1 = 587, freq2 = 880) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq1, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq2, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    // Web Audio unavailable
  }
}

function pickVoiceForLang(lang: Language): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const targetLocale = getSpeechLocale(lang).toLowerCase();
  const base = targetLocale.split('-')[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === targetLocale) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base)) ||
    null
  );
}

const LOCAL_LANG_MATCHERS: Array<{ code: Language; re: RegExp; confirm: string }> = [
  { code: 'te', re: /\b(telugu)\b|తెలుగు|तेलुगु|தெலுங்கு|ತೆಲುಗು|തെലുങ്ക്/i, confirm: 'భాష తెలుగులోకి మార్చబడింది.' },
  { code: 'hi', re: /\b(hindi)\b|हिन्दी|हिंदी|హిందీ|இந்தி|ಹಿಂದಿ|ഹിന്ദി/i, confirm: 'भाषा हिन्दी में बदल दी गई है।' },
  { code: 'ta', re: /\b(tamil)\b|தமிழ்|తమిళం|तमिल|ತಮಿಳು|തമിഴ്/i, confirm: 'மொழி தமிழுக்கு மாற்றப்பட்டது.' },
  { code: 'kn', re: /\b(kannada)\b|ಕನ್ನಡ|కన్నడ|कन्नड़|கன்னடம்|കന്നഡ/i, confirm: 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.' },
  { code: 'ml', re: /\b(malayalam)\b|മലയാളം|మలయాళం|मलयालम|மலையாளம்|ಮಲಯಾಳಂ/i, confirm: 'ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി.' },
  { code: 'en', re: /\b(english)\b|ఇంగ్లీష్|अंग्रेजी|ஆங்கிலம்|ಇಂಗ್ಲಿಷ್|ഇംഗ്ലീഷ്/i, confirm: 'Language switched to English.' },
];

const QUICK_CATEGORY_CHIPS: Array<{ label: string; path: string; reply: string }> = [
  { label: 'Grains', path: '/marketplace?category=grains', reply: 'Showing grains and rice listings.' },
  { label: 'Vegetables', path: '/marketplace?category=vegetables', reply: 'Showing fresh vegetable listings.' },
  { label: 'Spices', path: '/marketplace?category=spices', reply: 'Showing spices like chilli and turmeric.' },
  { label: 'Fruits', path: '/marketplace?category=fruits', reply: 'Showing fruit listings.' },
  { label: 'Find Farmers', path: '/find-farmers', reply: 'Opening Find Farmers with crops, land size, address, and phone.' },
  { label: 'Find Buyers', path: '/find-buyers', reply: 'Opening Find Buyers with buyer names, addresses, and phone.' },
  { label: 'Agreements', path: '/agreements', reply: 'Opening Digital Legal Agreements.' },
  { label: 'AI Guide', path: '/ai/guide', reply: 'Opening the 18-Stage AI Farming Guide.' },
];

const LOCAL_CATEGORIES: Array<{ key: string; re: RegExp; label: string }> = [
  { key: 'grains', re: /\b(grains?|cereals?|paddy|rice|wheat|millet)\b|ధాన్యాలు|వరి|బియ్యం|अनाज|धान/i, label: 'Grains' },
  { key: 'vegetables', re: /\b(vegetables?|veggies?|tomato|onion|brinjal)\b|కూరగాయలు|सब्जियां/i, label: 'Vegetables' },
  { key: 'spices', re: /\b(spices?|chilli|chillies|turmeric|pepper)\b|సుగంధ|మిర్చి|పసుపు|मसाले/i, label: 'Spices' },
  { key: 'fruits', re: /\b(fruits?|mango|banana|guava)\b|పండ్లు|फल/i, label: 'Fruits' },
  { key: 'pulses', re: /\b(pulses?|dal|lentils?|grams?)\b|పప్పు|दाल/i, label: 'Pulses' },
  { key: 'oilseeds', re: /\b(oilseeds?|groundnut|sesame|sunflower|soybean)\b|నూనె గింజలు|తిలలు/i, label: 'Oilseeds' },
  { key: 'commercial', re: /\b(commercial crops?|cotton|sugarcane)\b|పత్తి|చెరకు|वाणिज्यिक/i, label: 'Commercial Crops' },
];

const QUICK_ROUTES: Array<{ re: RegExp; path: string; label: string }> = [
  { re: /\b(find farmers?|farmers? directory|farmers? list|farmer info)\b|రైతులను|किसान खोजें/i, path: '/find-farmers', label: 'Find Farmers' },
  { re: /\b(find buyers?|buyers? directory|buyers? list|buyer info)\b|కొనుగోలుదారు|खरीदार खोजें/i, path: '/find-buyers', label: 'Find Buyers' },
  { re: /\b(upcoming harvest|coming harvest)\b/i, path: '/marketplace?upcoming=1', label: 'Upcoming Harvests' },
  { re: /\b(sell crop|sell my crop|marketplace|market|crops for sale|buy crops)\b|అమ్మాలి|మార్కెట్|बाज़ार|मंडी|சந்தை|ಮಾರುಕಟ್ಟೆ|വിപണി/i, path: '/marketplace', label: 'Marketplace' },
  { re: /\b(soil analysis|soil report|soil test)\b|మట్టి|मिट्टी|மண்|ಮಣ್ಣು|മണ്ണ്/i, path: '/ai/soil-analysis', label: 'Soil Analysis' },
  { re: /\b(disease|leaf scan|leaf photo|pest)\b|తెగులు|తెగుళ్ల|ఆకు|रोग|நோய்|ರೋಗ|രോഗനിർണ്ണയം/i, path: '/ai/disease-detection', label: 'Disease Detection' },
  { re: /\b(weather|forecast|rain)\b|వాతావరణ|వర్షం|मौसम|வானிலை|ಹವಾಮಾನ|കാലാവസ്ഥ/i, path: '/ai/weather-advisory', label: 'Weather Advisory' },
  { re: /\b(price comparison|compare price|mandi price)\b|ధరల|भाव|விலை|ಬೆಲೆ|വില/i, path: '/price-comparison', label: 'Price Comparison' },
  { re: /\b(farming guide|cultivation guide|ai guide)\b|మార్గదర్శి|गाइड|வழிகாட்டி|ಮಾರ್ಗದರ್ಶಿ|ഗൈഡ്/i, path: '/ai/guide', label: 'AI Farming Guide' },
  { re: /\b(crop recommend|which crop)\b|పంట సూచన|फसल सुझाव|பயிர் பரிந்துரை|ಬೆಳೆ ಶಿಫಾರಸು|വിള ശുപാർശ/i, path: '/ai/crop-recommendation', label: 'Crop Recommendation' },
  { re: /\b(seed recommend|which seed)\b|విత్తన|बीज|விதை|ಬೀಜ|വിത്ത്/i, path: '/ai/seed-recommendation', label: 'Seed Recommendation' },
  { re: /\b(expense|expenses|spending)\b|ఖర్చు|खर्च|செலவு|ವೆಚ್ಚ|ചെലവ്/i, path: '/farmer/expenses', label: 'Expense Tracking' },
  { re: /\b(crop calendar|calendar)\b|క్యాలెండర్|कैलेंडर|நாட்காட்டி|ಕ್ಯಾಲೆಂಡರ್|കലണ്ടർ/i, path: '/farmer/calendar', label: 'Crop Calendar' },
  { re: /\b(harvest plan|harvest planning)\b|కోత|कटाई|அறுவடை|ಕೊಯ್ಲು|വിളവെടുപ്പ്/i, path: '/farmer/harvest-planning', label: 'Harvest Planning' },
  { re: /\b(land management|my land|plots)\b|భూమి|भूमि|நிலம்|ಭೂಮಿ|ഭൂമി/i, path: '/farmer/land', label: 'Land Management' },
  { re: /\b(agreement|agreements|legal agreement|contract)\b|ఒప్పంద|समझौते|ஒப்பந்த|ಒಪ್ಪಂದ|കരാർ/i, path: '/agreements', label: 'Digital Agreements' },
  { re: /\b(video call|video calls|inspect)\b|వీడియో|वीडियो|வீடியோ|ವೀಡಿಯೊ|വീഡിയോ/i, path: '/video-calls', label: 'Video Calls' },
  { re: /\b(advance payment|payments)\b|చెల్లింపు|भुगतान|கட்டணம்|ಪಾವತಿ|പേയ്‌മെന്റ്/i, path: '/payments', label: 'Advance Payments' },
  { re: /\b(orders|delivery)\b|ఆర్డర్|ऑर्डर|ஆர்டர்|ಆರ್ಡರ್|ഓർഡർ/i, path: '/orders', label: 'Orders' },
  { re: /\b(buyer requirements|requirements)\b|అవసరాలు|आवश्यकताएं/i, path: '/buyer-requirements', label: 'Buyer Requirements' },
  { re: /\b(notifications|alerts)\b|నోటిఫికేషన్|सूचनाएं/i, path: '/notifications', label: 'Notifications' },
  { re: /\b(farmer registration|join as farmer|register farmer)\b|రైతు నమోదు|किसान पंजीकरण/i, path: '/register/farmer', label: 'Farmer Registration' },
  { re: /\b(buyer registration|join as buyer|register buyer)\b/i, path: '/register/buyer', label: 'Buyer Registration' },
  { re: /\b(my dashboard|dashboard)\b|డాష్‌బోర్డ్|डैशबोर्ड|முகப்பு பலகை|ಡ್ಯಾಶ್‌ಬೋರ್ಡ್|ഡാഷ്‌ബോರ್ಡ್/i, path: '/__dashboard__', label: 'Dashboard' },
  { re: /\b(home page|go home)\b|హోమ్|होम|முகப்பு|ಮುಖಪುಟ|ഹോം/i, path: '/', label: 'Home' },
  { re: /\b(about us|about)\b|మా గురించి|हमारे बारे/i, path: '/about', label: 'About Us' },
  { re: /\b(contact us|contact)\b|సంప్రదించండి|संपर्क/i, path: '/contact', label: 'Contact Us' },
  { re: /\b(login|sign in)\b|లాగిన్|लॉग इन/i, path: '/login', label: 'Sign In' },
];

export function GlobalVoiceAssistant() {
  const { language, setLanguage, t } = useLanguage();
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [wakeEnabled, setWakeEnabled] = useState(false);
  const [autoListenReply, setAutoListenReply] = useState(true);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! Talk to me like Alexa. Ask any farming question, find crop categories (grains, vegetables, spices, fruits), open Find Farmers or Find Buyers, or ask to navigate anywhere.',
    },
  ]);
  const [textCommand, setTextCommand] = useState('');
  const [notice, setNotice] = useState('');
  const [dictateLabel, setDictateLabel] = useState('');
  const [dictateMode, setDictateMode] = useState(false);

  const wakeEnabledRef = useRef(wakeEnabled);
  const autoListenRef = useRef(autoListenReply);
  const openRef = useRef(open);
  const listeningSingleRef = useRef(false);
  const dictateModeRef = useRef(false);
  const lastFocusedInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const recRef = useRef<RecognitionInstance | null>(null);
  const languageRef = useRef(language);
  const busyRef = useRef(false);
  const historyRef = useRef<ChatTurn[]>(messages);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const startSingleCaptureRef = useRef<(forFormDictation?: boolean) => void>(() => {});

  useEffect(() => {
    wakeEnabledRef.current = wakeEnabled;
  }, [wakeEnabled]);

  useEffect(() => {
    autoListenRef.current = autoListenReply;
  }, [autoListenReply]);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    dictateModeRef.current = dictateMode;
  }, [dictateMode]);

  useEffect(() => {
    historyRef.current = messages;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const appendTurn = useCallback((roleType: 'user' | 'assistant', text: string) => {
    const entry: ChatTurn = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: roleType,
      text,
    };
    setMessages((prev) => [...prev.slice(-24), entry]);
  }, []);

  // Remember the last focused form field on ANY page so farmers can dictate by voice
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (
        (target instanceof HTMLInputElement &&
          !['file', 'checkbox', 'radio', 'password', 'date', 'hidden', 'submit', 'button'].includes(target.type)) ||
        target instanceof HTMLTextAreaElement
      ) {
        if (target.closest('[data-no-translate]')) return;
        lastFocusedInputRef.current = target;
        setDictateLabel(describeElement(target));
      }
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);

  const stopAudio = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setVoiceState((prev) => (prev === 'speaking' ? (wakeEnabledRef.current ? 'wake' : 'idle') : prev));
  }, []);

  const speak = useCallback((text: string, langOverride?: Language, allowFollowUp = false) => {
    if (!('speechSynthesis' in window)) return;
    const targetLang = langOverride || languageRef.current;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = getSpeechLocale(targetLang);
    const matchedVoice = pickVoiceForLang(targetLang);
    if (matchedVoice) {
      utter.voice = matchedVoice;
      setNotice('');
    } else if (targetLang !== 'en') {
      const label = LANGUAGE_OPTIONS.find((l) => l.code === targetLang)?.englishLabel || targetLang;
      setNotice(`No ${label} system voice pack detected. Text reply is shown above; install the ${label} voice in OS settings for native speech.`);
    }
    utter.rate = 0.96;
    utter.onstart = () => setVoiceState('speaking');
    utter.onend = () => {
      if (allowFollowUp && autoListenRef.current && openRef.current && !listeningSingleRef.current && !wakeEnabledRef.current) {
        window.setTimeout(() => {
          if (openRef.current && !busyRef.current && !listeningSingleRef.current) {
            startSingleCaptureRef.current(false);
          }
        }, 350);
      } else {
        setVoiceState(wakeEnabledRef.current ? 'wake' : 'idle');
      }
    };
    utter.onerror = () => {
      setVoiceState(wakeEnabledRef.current ? 'wake' : 'idle');
    };
    window.speechSynthesis.speak(utter);
  }, []);

  const readCurrentPage = useCallback(() => {
    const main = document.querySelector('main');
    if (!main) {
      const msg = 'No main page content found to read.';
      appendTurn('assistant', msg);
      speak(msg);
      return;
    }
    const heading = main.querySelector('h1')?.textContent?.trim() || document.title;
    const paragraphs = Array.from(main.querySelectorAll('p'))
      .map((p) => p.textContent?.trim() || '')
      .filter((txt) => txt.length > 18)
      .slice(0, 2)
      .join(' ');
    const summary = `${heading}. ${paragraphs}`.slice(0, 360);
    appendTurn('assistant', summary);
    speak(summary);
  }, [appendTurn, speak]);

  const applyLanguage = useCallback(
    (next: Language) => {
      setLanguage(next);
      if (user) updateUserLanguage(user.uid, next).catch(() => {});
    },
    [setLanguage, user],
  );

  const fillFocusedField = useCallback(
    (rawVal: string) => {
      const target = lastFocusedInputRef.current;
      if (!target || !target.isConnected) {
        const msg = 'Please tap a form box first, then speak what to write.';
        appendTurn('assistant', msg);
        speak(msg);
        return false;
      }
      const val =
        target instanceof HTMLInputElement && target.type === 'number'
          ? rawVal.replace(/[^\d.]/g, '')
          : target instanceof HTMLInputElement && target.type === 'tel'
            ? rawVal.replace(/[^\d+]/g, '')
            : rawVal.trim();
      setReactInputValue(target, val);
      const label = describeElement(target);
      const msg = `Filled ${label}: ${val}`;
      appendTurn('assistant', msg);
      speak(val);
      return true;
    },
    [appendTurn, speak],
  );

  const resolveDashboardPath = useCallback(() => {
    if (role === 'farmer') return '/farmer/dashboard';
    if (role === 'buyer') return '/buyer/dashboard';
    if (role === 'admin') return '/admin/dashboard';
    return '/login';
  }, [role]);

  const runCommand = useCallback(
    async (raw: string, fromVoice = false) => {
      const text = raw.trim();
      if (!text || busyRef.current) return;

      // Dedicated dictation mode -> directly fill last focused form box
      if (dictateModeRef.current) {
        setDictateMode(false);
        dictateModeRef.current = false;
        setLiveTranscript(text);
        appendTurn('user', `[Box] ${text}`);
        fillFocusedField(text);
        return;
      }

      busyRef.current = true;
      setLiveTranscript(text);
      setNotice('');
      appendTurn('user', text);
      const lower = text.toLowerCase();

      // 1. Instant local: Stop audio
      if (/^(stop|quiet|mute|be quiet|ఆపు|ఆపండి|रुको|நிறுத்து|ನಿಲ್ಲಿಸಿ|നിർത്തൂ)/i.test(lower)) {
        stopAudio();
        appendTurn('assistant', 'Stopped audio.');
        busyRef.current = false;
        return;
      }

      // 2. Instant local: Dictate / fill active form box
      const fillMatch = text.match(/^(?:type|write|enter|fill|put)\s+(.+)/i);
      if (fillMatch && lastFocusedInputRef.current?.isConnected) {
        fillFocusedField(fillMatch[1]);
        busyRef.current = false;
        return;
      }

      // 3. Instant local: Scroll
      if (/(scroll|page)\s+(down|bottom|up|top)|కిందికి|పైకి|नीचे|ऊपर/i.test(lower)) {
        if (/bottom|end|కిందకు/i.test(lower)) {
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
          appendTurn('assistant', 'Scrolled to the bottom.');
        } else if (/top|beginning|పైకి పూర్తిగా/i.test(lower)) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          appendTurn('assistant', 'Scrolled to the top.');
        } else if (/up|పైకి|ऊपर/i.test(lower)) {
          window.scrollBy({ top: -520, behavior: 'smooth' });
          appendTurn('assistant', 'Scrolling up.');
        } else {
          window.scrollBy({ top: 520, behavior: 'smooth' });
          appendTurn('assistant', 'Scrolling down.');
        }
        busyRef.current = false;
        return;
      }

      // 4. Instant local: Go back
      if (/^(go back|back|previous page|వెనక్కి|पीछे जाओ)/i.test(lower)) {
        navigate(-1);
        const msg = 'Going back to the previous page.';
        appendTurn('assistant', msg);
        speak(msg);
        busyRef.current = false;
        return;
      }

      // 5. ONLY explicit "read this page" / "read aloud" triggers paragraph reader (never hijacks "help me" or questions!)
      if (/(read (this )?page|read (this )?screen|read aloud|పేజీ చదవ|पेज पढ़)/i.test(lower)) {
        readCurrentPage();
        busyRef.current = false;
        return;
      }

      // 6. Instant local: Switch language
      if (/(switch|change|language|speak in|translate|మార్చ|बदल|மாற்று|ಬದಲಿಸಿ|മാറ്റ)/i.test(lower)) {
        const found = LOCAL_LANG_MATCHERS.find((m) => m.re.test(text));
        if (found) {
          applyLanguage(found.code);
          appendTurn('assistant', found.confirm);
          speak(found.confirm, found.code, fromVoice);
          busyRef.current = false;
          return;
        }
      }

      // 7. Instant local: Sign out
      if (/(sign out|log out|logout|లాగ్ అవుట్|लॉग आउट)/i.test(lower) && user) {
        await logout();
        navigate('/');
        const msg = 'You have been signed out.';
        appendTurn('assistant', msg);
        speak(msg);
        busyRef.current = false;
        return;
      }

      // 8. Instant local: Direct category find (only for short direct commands)
      if (
        text.length < 48 &&
        /(open|show|find|go to|browse|category|categories|చూపించు|తెరవండి|खोलो|दिखाओ)/i.test(lower)
      ) {
        const catHit = LOCAL_CATEGORIES.find((c) => c.re.test(text));
        if (catHit) {
          navigate(`/marketplace?category=${catHit.key}`);
          const msg = `Opening the ${catHit.label} category in Marketplace.`;
          appendTurn('assistant', msg);
          speak(msg, undefined, false);
          busyRef.current = false;
          return;
        }
      }

      // 9. Instant local: Explicit direct route navigation
      if (/^(open|go to|navigate to|take me to|show me|తెరవండి|వెళ్ళండి|खोलो|திற|ತೆರೆಯಿರಿ|തുറക്കൂ)/i.test(text)) {
        const hit = QUICK_ROUTES.find((r) => r.re.test(text));
        if (hit) {
          const target = hit.path === '/__dashboard__' ? resolveDashboardPath() : hit.path;
          navigate(target);
          const msg = `Opening ${hit.label}.`;
          appendTurn('assistant', msg);
          speak(msg, undefined, false);
          busyRef.current = false;
          return;
        }
      }

      // 10. Multi-turn Conversational Gemini AI Router (Alexa-style chat + category discovery + navigation)
      setVoiceState('thinking');
      try {
        const mainHeading = document.querySelector('main h1')?.textContent?.trim() || '';
        const historyPayload = historyRef.current
          .filter((m) => m.id !== 'welcome')
          .slice(-8)
          .map((m) => ({ role: m.role, text: m.text }));

        const res = await executeVoiceCommand({
          transcript: text,
          language: languageRef.current,
          currentPath: location.pathname,
          pageSummary: mainHeading,
          userRole: role || 'guest',
          history: historyPayload,
        });

        appendTurn('assistant', res.spokenReply);
        let replyLang = languageRef.current;
        let navigated = false;

        if (res.action === 'switch_language' && res.switchLanguage) {
          applyLanguage(res.switchLanguage);
          replyLang = res.switchLanguage;
        } else if (res.action === 'search_category' && res.categoryFilter) {
          navigate(`/marketplace?category=${encodeURIComponent(res.categoryFilter.toLowerCase())}`);
          navigated = true;
        } else if (res.action === 'navigate' && res.targetPath) {
          navigate(res.targetPath);
          navigated = true;
        } else if (res.action === 'search_marketplace' && res.searchQuery) {
          navigate(`/marketplace?q=${encodeURIComponent(res.searchQuery)}`);
          navigated = true;
        } else if (res.action === 'scroll') {
          if (res.scrollDirection === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
          else if (res.scrollDirection === 'bottom') window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
          else if (res.scrollDirection === 'up') window.scrollBy({ top: -520, behavior: 'smooth' });
          else window.scrollBy({ top: 520, behavior: 'smooth' });
        } else if (res.action === 'go_back') {
          navigate(-1);
          navigated = true;
        } else if (res.action === 'read_page') {
          readCurrentPage();
          busyRef.current = false;
          return;
        } else if (res.action === 'fill_field' && res.fieldValue) {
          fillFocusedField(res.fieldValue);
          busyRef.current = false;
          return;
        } else if (res.action === 'sign_out' && user) {
          await logout();
          navigate('/');
          navigated = true;
        }

        // Continue listening for back-and-forth conversation on answers when spoken!
        speak(res.spokenReply, replyLang, fromVoice && !navigated);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to process voice command.';
        setNotice(msg);
        appendTurn('assistant', msg);
        setVoiceState(wakeEnabledRef.current ? 'wake' : 'idle');
      } finally {
        busyRef.current = false;
      }
    },
    [
      appendTurn,
      applyLanguage,
      fillFocusedField,
      location.pathname,
      logout,
      navigate,
      readCurrentPage,
      resolveDashboardPath,
      role,
      speak,
      stopAudio,
      user,
    ],
  );

  const stopRecognition = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.onend = () => {};
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    listeningSingleRef.current = false;
  }, []);

  const startSingleCapture = useCallback(
    (forFormDictation = false) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setOpen(true);
        setNotice('Voice recognition requires Chrome or Edge on desktop/Android. You can chat using the box below.');
        return;
      }
      stopRecognition();
      stopAudio();
      playActivationChime(forFormDictation ? 660 : 587, forFormDictation ? 988 : 880);
      setOpen(true);
      setNotice('');
      setLiveTranscript('');
      setDictateMode(forFormDictation);
      dictateModeRef.current = forFormDictation;
      setVoiceState('listening');
      listeningSingleRef.current = true;

      const rec = new Ctor();
      rec.lang = getSpeechLocale(languageRef.current);
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      let captured = '';
      rec.onresult = (event) => {
        let interim = '';
        let finalStr = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const txt = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) finalStr += txt;
          else interim += txt;
        }
        const combined = (finalStr || interim).trim();
        if (combined) {
          captured = combined;
          setLiveTranscript(combined);
        }
        if (finalStr.trim()) {
          listeningSingleRef.current = false;
          rec.stop();
          void runCommand(finalStr.trim(), true);
        }
      };
      rec.onerror = (e) => {
        listeningSingleRef.current = false;
        setDictateMode(false);
        dictateModeRef.current = false;
        if (e.error === 'not-allowed') {
          setWakeEnabled(false);
          setNotice('Microphone permission blocked. Allow mic access in your browser address bar.');
        } else if (e.error && e.error !== 'no-speech' && e.error !== 'aborted') {
          setNotice('Could not hear clearly. Tap the mic and try again.');
        }
        setVoiceState(wakeEnabledRef.current ? 'wake' : 'idle');
      };
      rec.onend = () => {
        if (listeningSingleRef.current && captured) {
          listeningSingleRef.current = false;
          void runCommand(captured, true);
        } else if (listeningSingleRef.current) {
          listeningSingleRef.current = false;
          setDictateMode(false);
          dictateModeRef.current = false;
          setVoiceState(wakeEnabledRef.current ? 'wake' : 'idle');
        }
      };
      recRef.current = rec;
      try {
        rec.start();
      } catch {
        listeningSingleRef.current = false;
        setVoiceState('idle');
      }
    },
    [runCommand, stopAudio, stopRecognition],
  );

  useEffect(() => {
    startSingleCaptureRef.current = startSingleCapture;
  }, [startSingleCapture]);

  // Continuous hands-free Wake Mode
  useEffect(() => {
    if (!wakeEnabled) {
      if (!listeningSingleRef.current) {
        stopRecognition();
        setVoiceState((prev) => (prev === 'wake' ? 'idle' : prev));
      }
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setWakeEnabled(false);
      setNotice('Hands-free wake listening requires Chrome or Edge.');
      return;
    }

    let cancelled = false;
    let restartTimer: number | null = null;

    const launchWakeLoop = () => {
      if (cancelled || !wakeEnabledRef.current || listeningSingleRef.current) return;
      stopRecognition();
      const rec = new Ctor();
      rec.lang = getSpeechLocale(languageRef.current);
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        if (busyRef.current) return;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0]?.transcript?.trim() || '';
          if (!text) continue;
          const { woke, command } = extractAfterWake(text);
          if (woke) {
            if (item.isFinal && command.length >= 2) {
              playActivationChime();
              setOpen(true);
              void runCommand(command, true);
              return;
            } else if (!command) {
              rec.stop();
              startSingleCapture(false);
              return;
            }
          }
        }
      };

      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          cancelled = true;
          setWakeEnabled(false);
          setNotice('Microphone permission blocked for wake mode.');
        }
      };

      rec.onend = () => {
        if (!cancelled && wakeEnabledRef.current && !listeningSingleRef.current) {
          restartTimer = window.setTimeout(launchWakeLoop, 450);
        }
      };

      recRef.current = rec;
      setVoiceState((prev) => (prev === 'speaking' || prev === 'thinking' ? prev : 'wake'));
      try {
        rec.start();
      } catch {
        restartTimer = window.setTimeout(launchWakeLoop, 1000);
      }
    };

    launchWakeLoop();

    return () => {
      cancelled = true;
      if (restartTimer) window.clearTimeout(restartTimer);
      if (!listeningSingleRef.current) stopRecognition();
    };
  }, [wakeEnabled, language, runCommand, startSingleCapture, stopRecognition]);

  useEffect(() => {
    return () => {
      stopRecognition();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [stopRecognition]);

  const statusLabel = dictateMode
    ? `Speak value for "${dictateLabel || 'box'}"...`
    : voiceState === 'listening'
      ? t('voiceListening')
      : voiceState === 'thinking'
        ? t('loading')
        : voiceState === 'speaking'
          ? 'Speaking...'
          : voiceState === 'wake'
            ? t('voiceWakeOn')
            : 'Talk or type to chat & find categories';

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = textCommand.trim();
    if (!val) return;
    setTextCommand('');
    void runCommand(val, false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 no-print flex flex-col items-end gap-2.5">
      {open && (
        <div className="w-[370px] max-w-[calc(100vw-2rem)] bg-white border border-[#174D32]/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
          <div className="bg-[#174D32] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Radio
                className={`w-4 h-4 shrink-0 ${
                  voiceState === 'listening' || voiceState === 'wake'
                    ? 'text-[#E9A23B]'
                    : 'text-[#6EAA45]'
                }`}
              />
              <span className="font-display text-sm font-bold truncate">{t('voiceTitle')}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: 'welcome',
                      role: 'assistant',
                      text: 'Chat cleared. Ask me anything or pick a category below.',
                    },
                  ])
                }
                className="p-1.5 text-white/75 hover:text-white rounded-md cursor-pointer"
                aria-label="Clear conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <Link
                to="/voice-assistant"
                onClick={() => setOpen(false)}
                className="p-1.5 text-white/75 hover:text-white rounded-md"
                aria-label="Open full voice assistant page"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 text-white/75 hover:text-white rounded-md cursor-pointer"
                aria-label="Close voice panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3 flex-1 flex flex-col min-h-0">
            {/* Mic & status */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (voiceState === 'listening') {
                    stopRecognition();
                    setDictateMode(false);
                    dictateModeRef.current = false;
                    setVoiceState(wakeEnabled ? 'wake' : 'idle');
                  } else {
                    startSingleCapture(false);
                  }
                }}
                className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-transform cursor-pointer ${
                  voiceState === 'listening'
                    ? 'bg-[#E9A23B] text-[#17281E] scale-105 ring-4 ring-[#E9A23B]/40'
                    : 'bg-[#174D32] text-white hover:bg-[#103824]'
                }`}
                aria-label={voiceState === 'listening' ? 'Stop listening' : 'Tap to speak'}
              >
                {voiceState === 'listening' ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#174D32]">{statusLabel}</p>
                <p className="text-[11px] text-[#55665B] leading-snug truncate mt-0.5">
                  {liveTranscript ? `"${liveTranscript}"` : 'Ask questions or say "open spices"'}
                </p>
              </div>
              {voiceState === 'speaking' && (
                <button
                  type="button"
                  onClick={stopAudio}
                  className="p-2 rounded-lg bg-[#FEF3F2] text-[#B42318] cursor-pointer shrink-0"
                  aria-label="Stop speaking"
                >
                  <VolumeX className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Category & Directory Chips */}
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {QUICK_CATEGORY_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    navigate(chip.path);
                    appendTurn('assistant', chip.reply);
                    speak(chip.reply, undefined, false);
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F5F4EC] text-[#174D32] border border-[#174D32]/15 hover:bg-[#174D32] hover:text-white transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Scrollable Multi-Turn Conversation */}
            <div className="flex-1 min-h-[160px] max-h-[260px] overflow-y-auto bg-[#F5F4EC]/70 border border-[#174D32]/10 rounded-xl p-3 space-y-2.5">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed flex items-start gap-1.5 ${
                      m.role === 'user'
                        ? 'bg-[#174D32] text-white'
                        : 'bg-white text-[#17281E] border border-[#174D32]/10'
                    }`}
                  >
                    <span>{m.text}</span>
                    {m.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => speak(m.text)}
                        className="p-0.5 text-[#174D32] hover:text-[#6EAA45] shrink-0 cursor-pointer"
                        aria-label="Play answer audio"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {voiceState === 'thinking' && (
                <div className="text-[11px] text-[#55665B] italic">Thinking...</div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {dictateLabel && (
              <button
                type="button"
                onClick={() => startSingleCapture(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E9A23B]/20 text-[#17281E] hover:bg-[#E9A23B]/35 border border-[#E9A23B]/50 cursor-pointer shrink-0"
              >
                <Keyboard className="w-3.5 h-3.5" />
                Speak into &ldquo;{dictateLabel}&rdquo;
              </button>
            )}

            {notice && (
              <p className="text-[11px] text-[#B42318] bg-[#FEF3F2] px-2.5 py-2 rounded-md leading-snug shrink-0">
                {notice}
              </p>
            )}

            {/* Mode toggles */}
            <div className="grid grid-cols-3 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setWakeEnabled((v) => !v)}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                  wakeEnabled
                    ? 'bg-[#6EAA45] text-white'
                    : 'bg-[#F5F4EC] text-[#174D32] border border-[#174D32]/15'
                }`}
              >
                {wakeEnabled ? 'Wake: ON' : 'Wake: OFF'}
              </button>
              <button
                type="button"
                onClick={() => setAutoListenReply((v) => !v)}
                className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                  autoListenReply
                    ? 'bg-[#174D32]/15 text-[#174D32] border border-[#174D32]/25'
                    : 'bg-[#F5F4EC] text-[#55665B] border border-[#174D32]/10'
                }`}
              >
                <MessageSquare className="w-3 h-3" />
                {autoListenReply ? 'Auto-Reply' : 'Manual'}
              </button>
              <button
                type="button"
                onClick={readCurrentPage}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-semibold bg-[#F5F4EC] text-[#174D32] border border-[#174D32]/15 hover:bg-[#174D32]/5 cursor-pointer"
              >
                <BookOpen className="w-3 h-3" />
                Read Page
              </button>
            </div>

            <form onSubmit={handleTextSubmit} className="flex gap-2 shrink-0">
              <input
                value={textCommand}
                onChange={(e) => setTextCommand(e.target.value)}
                placeholder="Ask anything or find categories..."
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#F5F4EC] border border-[#174D32]/15 rounded-lg text-[#17281E] focus:border-[#6EAA45] outline-none"
              />
              <button
                type="submit"
                disabled={!textCommand.trim() || voiceState === 'thinking'}
                className="px-3 py-2 bg-[#174D32] text-white rounded-lg hover:bg-[#103824] disabled:opacity-50 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        {!open && (
          <button
            type="button"
            onClick={() => startSingleCapture(false)}
            className="hidden sm:inline-flex items-center px-3 py-2 rounded-full bg-white text-[#174D32] border border-[#174D32]/20 shadow-md text-xs font-bold hover:bg-[#F5F4EC] cursor-pointer"
          >
            {t('voiceTitle')}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (!open) {
              startSingleCapture(false);
            } else {
              setOpen(false);
            }
          }}
          className={`w-13 h-13 rounded-full shadow-lg flex items-center justify-center transition-all cursor-pointer ${
            voiceState === 'listening'
              ? 'bg-[#E9A23B] text-[#17281E] ring-4 ring-[#E9A23B]/40'
              : wakeEnabled
                ? 'bg-[#174D32] text-white ring-4 ring-[#6EAA45]/45'
                : 'bg-[#174D32] text-white hover:bg-[#103824]'
          }`}
          aria-label="Open SMART FARMER voice assistant"
        >
          {open ? <X className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}
