import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { updateUserLanguage } from '../firebase/firestoreService';
import type { Language } from '../types';

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();
  const { user } = useAuth();

  const handleChange = (next: Language) => {
    setLanguage(next);
    if (user) {
      updateUserLanguage(user.uid, next).catch(() => {});
    }
  };

  return (
    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174D32] shrink-0">
      <Globe className="w-3.5 h-3.5 text-[#6EAA45] shrink-0" />
      <select
        aria-label="Select website language"
        value={language}
        onChange={(e) => handleChange(e.target.value as Language)}
        className={`bg-transparent border border-[#174D32]/20 rounded-md text-[#174D32] font-semibold cursor-pointer focus:border-[#6EAA45] outline-none ${
          compact ? 'px-1.5 py-1 text-xs' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code} className="text-[#17281E]">
            {opt.nativeLabel} ({opt.englishLabel})
          </option>
        ))}
      </select>
    </label>
  );
}
