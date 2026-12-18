import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, primaryBtnCls, secondaryBtnCls } from '../components/UiHelpers';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getSpeechLocale, LANGUAGE_OPTIONS } from '../i18n/translations';
import { executeVoiceCommand } from '../services/aiService';
import { updateUserLanguage } from '../firebase/firestoreService';
import type { Language } from '../types';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS: Record<Language, string[]> = {
  en: [
    'Open marketplace and search tomato',
    'Switch language to Hindi',
    'How do I prevent leaf curl in chillies organically?',
  ],
  te: [
    'మిర్చి పంటలో ఆకు ముడత నివారణ ఎలా?',
    'సేంద్రీయ పసుపు సాగుకు సూచనలు ఇవ్వండి.',
    'ఓపెన్ మార్కెట్',
  ],
  hi: [
    'मिर्च में पत्ती मरोड़ रोग की जैविक रोकथाम कैसे करें?',
    'धान की सही बुवाई दूरी क्या है?',
    'बाज़ार खोलो',
  ],
  ta: [
    'மிளகாய் இலை சுருட்டு நோயை இயற்கையாக தடுப்பது எப்படி?',
    'சம்பா நெல் நடவு இடைவெளி என்ன?',
    'சந்தையைத் திற',
  ],
  kn: [
    'ಮೆಣಸಿನಕಾಯಿಯಲ್ಲಿ ಎಲೆ ಮುದುಡು ರೋಗ ತಡೆಗಟ್ಟುವುದು ಹೇಗೆ?',
    'ಸಾವಯವ ಅರಿಶಿನ ಕೃಷಿಗೆ ಸಲಹೆ ನೀಡಿ.',
    'ಮಾರುಕಟ್ಟೆ ತೆರೆಯಿರಿ',
  ],
  ml: [
    'മുളകിലെ ഇല ചുരുളൽ രോഗം ജൈവരീതിയിൽ എങ്ങനെ തടയാം?',
    'നെൽകൃഷിക്ക് ഏറ്റവും നല്ല ഇടയകലം എത്ര?',
    'വിപണി തുറക്കൂ',
  ],
};

function pickVoice(lang: Language): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const target = getSpeechLocale(lang).toLowerCase();
  const base = target.split('-')[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === target) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base)) ||
    null
  );
}

export function VoiceAssistantPage() {
  const { language, setLanguage, t } = useLanguage();
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [voiceNote, setVoiceNote] = useState('');
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const speakText = (text: string, langOverride?: Language) => {
    if (!('speechSynthesis' in window)) return;
    const targetLang = langOverride || language;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = getSpeechLocale(targetLang);
    const matched = pickVoice(targetLang);
    if (matched) {
      utter.voice = matched;
      setVoiceNote('');
    } else if (targetLang !== 'en') {
      const label = LANGUAGE_OPTIONS.find((l) => l.code === targetLang)?.englishLabel || targetLang;
      setVoiceNote(`No ${label} speech voice found on this device. Install the ${label} voice pack in OS settings for native pronunciation.`);
    }
    utter.rate = 0.95;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const handleLanguageSelect = (next: Language) => {
    setLanguage(next);
    if (user) updateUserLanguage(user.uid, next).catch(() => {});
  };

  const handleSend = async (textOverride?: string) => {
    const queryText = (textOverride ?? input).trim();
    if (!queryText) return;
    setInput('');
    setError('');

    const nextHistory: Message[] = [...messages, { role: 'user', text: queryText }];
    setMessages(nextHistory);
    setBusy(true);
    try {
      const res = await executeVoiceCommand({
        transcript: queryText,
        language,
        currentPath: '/voice-assistant',
        pageSummary: 'Full Voice Assistant Console',
        userRole: role || 'guest',
        history: messages.slice(-8),
      });
      setMessages([...nextHistory, { role: 'assistant', text: res.spokenReply }]);

      let replyLang = language;
      if (res.action === 'switch_language' && res.switchLanguage) {
        handleLanguageSelect(res.switchLanguage);
        replyLang = res.switchLanguage;
      } else if (res.action === 'search_category' && res.categoryFilter) {
        setTimeout(() => navigate(`/marketplace?category=${encodeURIComponent(res.categoryFilter!.toLowerCase())}`), 650);
      } else if (res.action === 'navigate' && res.targetPath) {
        setTimeout(() => navigate(res.targetPath!), 650);
      } else if (res.action === 'search_marketplace' && res.searchQuery) {
        setTimeout(() => navigate(`/marketplace?q=${encodeURIComponent(res.searchQuery!)}`), 650);
      } else if (res.action === 'go_back') {
        setTimeout(() => navigate(-1), 650);
      } else if (res.action === 'sign_out' && user) {
        await logout();
        navigate('/');
      }

      speakText(res.spokenReply, replyLang);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI voice service.');
    } finally {
      setBusy(false);
    }
  };

  const toggleListening = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Speech recognition is not supported in this browser. Use Google Chrome or Microsoft Edge on Windows/Android, or type below.');
      return;
    }

    setError('');
    const recognition = new SpeechRec();
    recognition.lang = getSpeechLocale(language);
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) void handleSend(transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      setError('Could not capture voice clearly. Please check microphone permission.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  return (
    <DashboardLayout
      title={t('voiceTitle')}
      subtitle={t('voiceHint')}
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => handleLanguageSelect(opt.code)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                language === opt.code
                  ? 'bg-[#174D32] text-white'
                  : 'bg-white border border-[#174D32]/20 text-[#174D32] hover:bg-[#174D32]/5'
              }`}
            >
              {opt.nativeLabel}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-4 ${cardCls} p-6 flex flex-col items-center text-center h-fit`}>
          <button
            type="button"
            onClick={toggleListening}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-transform cursor-pointer mb-4 ${
              listening
                ? 'bg-[#E9A23B] text-[#17281E] scale-105 ring-4 ring-[#E9A23B]/40'
                : 'bg-[#174D32] text-white hover:bg-[#103824]'
            }`}
            aria-label={listening ? 'Stop listening' : 'Start speaking'}
          >
            {listening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
          </button>
          <h2 className="font-display text-lg font-bold text-[#174D32] mb-1">
            {listening ? t('voiceListening') : t('voiceTap')}
          </h2>
          <p className="text-xs text-[#55665B] mb-2">
            Locale: <span className="font-mono">{getSpeechLocale(language)}</span>
          </p>
          <p className="text-xs text-[#55665B] mb-5">
            {t('voiceHint')}
          </p>
          {speaking && (
            <button type="button" onClick={stopSpeaking} className={secondaryBtnCls}>
              <VolumeX className="w-4 h-4" /> {t('voiceStopAudio')}
            </button>
          )}
          {voiceNote && (
            <p className="mt-3 text-[11px] text-[#B42318] bg-[#FEF3F2] px-3 py-2 rounded-lg text-left">
              {voiceNote}
            </p>
          )}
          <div className="w-full pt-5 mt-5 border-t border-[#174D32]/10 text-left space-y-1.5">
            <p className="text-xs font-semibold text-[#174D32]">Quick Voice Commands</p>
            {(QUICK_PROMPTS[language] || QUICK_PROMPTS.en).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="w-full text-left text-xs px-3 py-2 rounded-lg bg-[#F5F4EC] hover:bg-[#6EAA45]/15 text-[#17281E] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-[#55665B] text-left">
            Tip: Use the floating mic button in the bottom-right corner on any page to enable hands-free &ldquo;Hey Smart Farmer&rdquo; wake mode.
          </p>
        </div>

        <div className={`lg:col-span-8 ${cardCls} flex flex-col min-h-[480px]`}>
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[480px]">
            {messages.length === 0 && (
              <div className="h-full flex items-center justify-center text-sm text-[#55665B] text-center py-16">
                {t('voiceHint')}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#174D32] text-white'
                      : 'bg-[#F5F4EC] text-[#17281E]'
                  }`}
                >
                  {m.text}
                  {m.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakText(m.text)}
                      className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#174D32] hover:text-[#6EAA45] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Read aloud
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="text-xs text-[#55665B]">{t('loading')}</p>}
            {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-4 border-t border-[#174D32]/10 flex gap-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('voiceHint')}
              className={inputCls}
            />
            <button type="submit" disabled={busy || !input.trim()} className={primaryBtnCls}>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
