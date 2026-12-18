import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Send } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, primaryBtnCls } from '../components/UiHelpers';
import { CULTIVATION_STAGES } from '../data/staticData';
import { useLanguage } from '../context/LanguageContext';
import { askFarmingAssistant, translateTexts } from '../services/aiService';

interface TranslatedStage {
  title: string;
  summary: string;
  steps: string[];
}

export function AiFarmingGuidePage() {
  const { language, t } = useLanguage();
  const [selectedId, setSelectedId] = useState(CULTIVATION_STAGES[0].id);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState('');

  // Cache translated stage content & stage titles in memory to avoid redundant API calls
  const stageCacheRef = useRef<Record<string, TranslatedStage>>({});
  const titleCacheRef = useRef<Record<string, string[]>>({});
  const [translatedStage, setTranslatedStage] = useState<TranslatedStage | null>(null);
  const [translatedTitles, setTranslatedTitles] = useState<string[] | null>(null);

  const stage = CULTIVATION_STAGES.find((s) => s.id === selectedId) || CULTIVATION_STAGES[0];
  const needsTranslation = language !== 'en' && language !== 'te';

  // Translate sidebar stage titles once per non-en/te language
  useEffect(() => {
    if (!needsTranslation) {
      setTranslatedTitles(null);
      return;
    }
    const cached = titleCacheRef.current[language];
    if (cached) {
      setTranslatedTitles(cached);
      return;
    }
    let cancelled = false;
    translateTexts(
      CULTIVATION_STAGES.map((s) => s.titleEn),
      language
    )
      .then((res) => {
        if (cancelled) return;
        if (res.translations?.length === CULTIVATION_STAGES.length) {
          titleCacheRef.current[language] = res.translations;
          setTranslatedTitles(res.translations);
        }
      })
      .catch(() => {
        // Fallback to English titles silently
      });
    return () => {
      cancelled = true;
    };
  }, [language, needsTranslation]);

  // Translate active stage detail on demand and cache
  useEffect(() => {
    if (!needsTranslation) {
      setTranslatedStage(null);
      setTranslating(false);
      return;
    }
    const cacheKey = `${language}:${stage.id}`;
    const cached = stageCacheRef.current[cacheKey];
    if (cached) {
      setTranslatedStage(cached);
      setTranslating(false);
      return;
    }
    let cancelled = false;
    setTranslating(true);
    const payload = [stage.titleEn, stage.summaryEn, ...stage.stepsEn];
    translateTexts(payload, language)
      .then((res) => {
        if (cancelled) return;
        if (res.translations?.length >= 2) {
          const item: TranslatedStage = {
            title: res.translations[0] || stage.titleEn,
            summary: res.translations[1] || stage.summaryEn,
            steps: res.translations.slice(2).length ? res.translations.slice(2) : stage.stepsEn,
          };
          stageCacheRef.current[cacheKey] = item;
          setTranslatedStage(item);
        }
      })
      .catch(() => {
        // Keep English fallback
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [language, needsTranslation, stage]);

  const title =
    language === 'te'
      ? stage.titleTe
      : needsTranslation && translatedStage
        ? translatedStage.title
        : stage.titleEn;
  const summary =
    language === 'te'
      ? stage.summaryTe
      : needsTranslation && translatedStage
        ? translatedStage.summary
        : stage.summaryEn;
  const steps =
    language === 'te'
      ? stage.stepsTe
      : needsTranslation && translatedStage
        ? translatedStage.steps
        : stage.stepsEn;

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setBusy(true);
    setError('');
    setAnswer('');
    try {
      const res = await askFarmingAssistant({
        message: question.trim(),
        language,
        stage: `${stage.number}. ${stage.titleEn}`,
      });
      setAnswer(res.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Gemini AI.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout title={t('sbGuide')} subtitle={t('heroChip1')}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-4 ${cardCls} p-3 max-h-[680px] overflow-y-auto space-y-1`}>
          {CULTIVATION_STAGES.map((s, idx) => {
            const active = s.id === selectedId;
            const itemTitle =
              language === 'te'
                ? s.titleTe
                : needsTranslation && translatedTitles?.[idx]
                  ? translatedTitles[idx]
                  : s.titleEn;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedId(s.id);
                  setAnswer('');
                  setError('');
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-3 cursor-pointer ${
                  active ? 'bg-[#174D32] text-white' : 'text-[#17281E] hover:bg-[#F5F4EC]'
                }`}
              >
                <span className={`font-mono text-xs font-semibold ${active ? 'text-[#E9A23B]' : 'text-[#6EAA45]'}`}>
                  {s.number}
                </span>
                <span className="truncate font-medium">{itemTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className={`${cardCls} p-6 sm:p-8`}>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#6EAA45] mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                <span>Stage {stage.number} of 18</span>
              </div>
              {translating && <span className="text-[#55665B]">{t('loading')}</span>}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#174D32] mb-2">
              {title}
            </h2>
            <p className="text-sm text-[#55665B] leading-relaxed mb-6">{summary}</p>
            <div className="space-y-3">
              {steps.map((step, i) => (
                <div key={i} className="flex items-start gap-3 p-4 bg-[#F5F4EC] rounded-lg">
                  <span className="font-mono text-xs font-bold text-[#174D32] mt-0.5">{i + 1}.</span>
                  <p className="text-sm text-[#17281E] leading-relaxed">{step}</p>
                </div>
              ))}
            </div>
          </div>

          <div className={`${cardCls} p-6`}>
            <h3 className="font-display text-base font-bold text-[#174D32] mb-1">
              {t('askVoice')} · {title}
            </h3>
            <p className="text-xs text-[#55665B] mb-4">
              {t('voiceHint')}
            </p>
            <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-3">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`e.g., ${stage.titleEn}`}
                className={inputCls}
              />
              <button type="submit" disabled={busy || !question.trim()} className={primaryBtnCls}>
                <Send className="w-4 h-4" />
                {busy ? t('loading') : 'Ask AI'}
              </button>
            </form>
            {error && (
              <div className="mt-4 p-3.5 text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
                {error}
              </div>
            )}
            {answer && (
              <div className="mt-4 p-5 bg-[#F5F4EC] border border-[#174D32]/15 rounded-xl whitespace-pre-wrap text-sm leading-relaxed text-[#17281E]">
                {answer}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
