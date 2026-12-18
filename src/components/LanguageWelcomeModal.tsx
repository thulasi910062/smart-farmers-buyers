import { useEffect, useState } from 'react';
import { Globe, Mic, Volume2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getSpeechLocale, LANGUAGE_OPTIONS } from '../i18n/translations';
import { updateUserLanguage } from '../firebase/firestoreService';
import type { Language } from '../types';

const GREETINGS: Record<Language, { line: string; spoken: string; sub: string }> = {
  te: {
    line: 'నమస్కారం! తెలుగు ఎంచుకోండి',
    spoken: 'నమస్కారం! స్మార్ట్ ఫార్మర్‌కు స్వాగతం. తెలుగు కోసం నొక్కండి.',
    sub: 'మొత్తం వెబ్‌సైట్ & ఫారమ్‌లు తెలుగులో కనిపిస్తాయి',
  },
  hi: {
    line: 'नमस्ते! हिन्दी चुनें',
    spoken: 'नमस्ते! स्मार्ट फार्मर में आपका स्वागत है। हिन्दी के लिए दबाएं।',
    sub: 'पूरी वेबसाइट और फॉर्म हिन्दी में दिखेंगे',
  },
  ta: {
    line: 'வணக்கம்! தமிழை தேர்வு செய்க',
    spoken: 'வணக்கம்! ஸ்மார்ட் பார்மருக்கு வரவேற்கிறோம். தமிழுக்கு தட்டவும்.',
    sub: 'முழு இணையதளம் மற்றும் படிவங்கள் தமிழில் தெரியும்',
  },
  kn: {
    line: 'ನಮಸ್ಕಾರ! ಕನ್ನಡ ಆಯ್ಕೆಮಾಡಿ',
    spoken: 'ನಮಸ್ಕಾರ! ಸ್ಮಾರ್ಟ್ ಫಾರ್ಮರ್‌ಗೆ ಸ್ವಾಗತ. ಕನ್ನಡಕ್ಕೆ ಒತ್ತಿ.',
    sub: 'ಪೂರ್ಣ ವೆಬ್‌ಸೈಟ್ ಮತ್ತು ಫಾರ್ಮ್‌ಗಳು ಕನ್ನಡದಲ್ಲಿ ಕಾಣುತ್ತವೆ',
  },
  ml: {
    line: 'നമസ്കാരം! മലയാളം തിരഞ്ഞെടുക്കൂ',
    spoken: 'നമസ്കാരം! സ്മാർട്ട് ഫാർമറിലേക്ക് സ്വാഗതം. മലയാളത്തിനായി തൊടുക.',
    sub: 'വെബ്‌സൈറ്റും ഫോമുകളും മലയാളത്തിൽ കാണാം',
  },
  en: {
    line: 'Welcome! Choose English',
    spoken: 'Welcome to Smart Farmer. Tap here to continue in English.',
    sub: 'All pages, forms, and voice guidance in English',
  },
};

function speakGreeting(text: string, lang: Language) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const locale = getSpeechLocale(lang);
  utter.lang = locale;
  const voices = window.speechSynthesis.getVoices();
  const base = locale.split('-')[0].toLowerCase();
  const matched =
    voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base));
  if (matched) utter.voice = matched;
  utter.rate = 0.94;
  window.speechSynthesis.speak(utter);
}

export function LanguageWelcomeModal() {
  const { hasChosenLanguage, setLanguage } = useLanguage();
  const { user } = useAuth();
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');

  useEffect(() => {
    if (hasChosenLanguage) return;
    // Pre-load voices list on browsers that populate asynchronously
    if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
  }, [hasChosenLanguage]);

  if (hasChosenLanguage) return null;

  const choose = (lang: Language) => {
    setLanguage(lang);
    if (user) {
      updateUserLanguage(user.uid, lang).catch(() => {});
    }
    const welcomeText = GREETINGS[lang].spoken;
    speakGreeting(welcomeText, lang);
  };

  const listenForLanguage = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceStatus('Please tap a language button above.');
      return;
    }
    setListening(true);
    setVoiceStatus('Say: Telugu, Hindi, Tamil, Kannada, Malayalam, or English...');
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 2;
    rec.onresult = (event) => {
      const said = (event.results?.[0]?.[0]?.transcript || '').toLowerCase();
      if (/telugu|తెలుగు/.test(said)) choose('te');
      else if (/hindi|हिन्दी|हिंदी/.test(said)) choose('hi');
      else if (/tamil|தமிழ்/.test(said)) choose('ta');
      else if (/kannada|ಕನ್ನಡ/.test(said)) choose('kn');
      else if (/malayalam|മലയാളം/.test(said)) choose('ml');
      else if (/english/.test(said)) choose('en');
      else setVoiceStatus(`Heard "${said}". Please tap your language below.`);
    };
    rec.onerror = () => setVoiceStatus('Could not hear clearly. Please tap a language card.');
    rec.onend = () => setListening(false);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div
      data-no-translate
      className="fixed inset-0 z-[100] bg-[#103824]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your language"
    >
      <div className="bg-[#F5F4EC] border border-[#174D32]/20 rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#174D32]">
              SMART FARMER
            </p>
            <p className="text-sm text-[#45574C]">
              Choose your language first · మీ భాషను ఎంచుకోండి · अपनी भाषा चुनें
            </p>
          </div>
          <Globe className="w-7 h-7 text-[#6EAA45] shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          {LANGUAGE_OPTIONS.map((opt) => {
            const g = GREETINGS[opt.code];
            return (
              <div
                key={opt.code}
                className="flex items-stretch bg-white border border-[#174D32]/15 rounded-xl overflow-hidden hover:border-[#6EAA45] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => choose(opt.code)}
                  className="flex-1 text-left px-4 py-3.5 hover:bg-[#6EAA45]/5 cursor-pointer"
                >
                  <div className="font-display text-lg font-extrabold text-[#174D32]">
                    {opt.nativeLabel}
                  </div>
                  <div className="text-xs font-medium text-[#55665B]">
                    {opt.englishLabel} · {g.sub}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => speakGreeting(g.spoken, opt.code)}
                  className="px-3.5 border-l border-[#174D32]/10 text-[#174D32] hover:bg-[#174D32]/5 flex items-center justify-center cursor-pointer"
                  aria-label={`Listen to ${opt.englishLabel}`}
                  title={`Listen (${opt.englishLabel})`}
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#174D32]/12">
          <button
            type="button"
            onClick={listenForLanguage}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              listening
                ? 'bg-[#E9A23B] text-[#17281E]'
                : 'bg-[#174D32] text-white hover:bg-[#103824]'
            }`}
          >
            <Mic className="w-4 h-4" />
            {listening ? 'Listening...' : 'Speak Your Language (Voice)'}
          </button>
          <p className="text-xs text-[#55665B]">
            {voiceStatus || 'You can change language or use the Alexa-style mic anytime.'}
          </p>
        </div>
      </div>
    </div>
  );
}
