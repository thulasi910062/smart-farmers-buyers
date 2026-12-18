import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Language } from '../types';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';

const VALID_LANGS: Language[] = ['en', 'te', 'hi', 'ta', 'kn', 'ml'];

interface LanguageContextValue {
  language: Language;
  hasChosenLanguage: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
  currentLangName: string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('sf_language') as Language | null;
      return saved && VALID_LANGS.includes(saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sf_language_chosen') === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('sf_language', language);
    } catch {
      // ignore storage failure
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    if (!VALID_LANGS.includes(lang)) return;
    setLanguageState(lang);
    setHasChosenLanguage(true);
    try {
      localStorage.setItem('sf_language_chosen', 'true');
      localStorage.setItem('sf_language', lang);
    } catch {
      // ignore storage failure
    }
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => {
      const idx = VALID_LANGS.indexOf(prev);
      const next = VALID_LANGS[(idx + 1) % VALID_LANGS.length];
      setHasChosenLanguage(true);
      try {
        localStorage.setItem('sf_language_chosen', 'true');
        localStorage.setItem('sf_language', next);
      } catch {
        // ignore storage failure
      }
      return next;
    });
  };

  const t = (key: string) =>
    TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.en[key] ?? key;

  const currentLangName =
    LANGUAGE_OPTIONS.find((l) => l.code === language)?.nativeLabel || 'English';

  return (
    <LanguageContext.Provider
      value={{ language, hasChosenLanguage, setLanguage, toggleLanguage, t, currentLangName }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
