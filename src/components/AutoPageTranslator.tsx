import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { translateTexts } from '../services/aiService';
import type { Language } from '../types';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG', 'PATH', 'TEXTAREA']);
const ATTR_NAMES = ['placeholder', 'aria-label', 'title'] as const;

const SCRIPT_RE: Record<Language, RegExp | null> = {
  en: null,
  te: /[\u0C00-\u0C7F]/,
  hi: /[\u0900-\u097F]/,
  ta: /[\u0B80-\u0BFF]/,
  kn: /[\u0C80-\u0CFF]/,
  ml: /[\u0D00-\u0D7F]/,
};

function cacheStorageKey(lang: Language) {
  return `sf_tr_v1_${lang}`;
}

function loadCache(lang: Language): Record<string, string> {
  if (lang === 'en') return {};
  try {
    const raw = localStorage.getItem(cacheStorageKey(lang));
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveCache(lang: Language, map: Record<string, string>) {
  if (lang === 'en') return;
  try {
    // Keep cache bounded so localStorage stays lightweight
    const entries = Object.entries(map);
    const trimmed = entries.length > 1800 ? Object.fromEntries(entries.slice(-1600)) : map;
    localStorage.setItem(cacheStorageKey(lang), JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

function shouldSkipText(text: string, targetLang: Language): boolean {
  const s = text.trim();
  if (s.length < 2) return true;
  if (s.length > 600) return true;
  // Brand & tokens that shouldn't be translated
  if (s === 'SMART FARMER' || s === 'AI' || s === 'OTP' || s === 'pH' || s === 'NPK') return true;
  if (/^(https?:\/\/|\/|[a-zA-Z0-9._%+-]+@)/.test(s)) return true;
  // Skip pure numbers, currency, dates, units, punctuation
  if (/^[\d\s.,:%/+\-–—₹()°'"·•*!?&]+$/.test(s)) return true;
  // Skip if no Latin letters at all (already non-English or symbolic)
  if (!/[A-Za-z]/.test(s)) return true;
  // Skip if already mostly written in the target Indic script
  const scriptRe = SCRIPT_RE[targetLang];
  if (scriptRe && scriptRe.test(s)) return true;
  // Skip short locale tags like (en-IN) or SF-123
  if (/^\([a-z]{2}-[A-Z]{2}\)$/.test(s)) return true;
  if (/^SF-[A-Z0-9-]+$/.test(s)) return true;
  return false;
}

function isInsideSkipped(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute('data-no-translate')) return true;
    cur = cur.parentElement;
  }
  return false;
}

export function AutoPageTranslator() {
  const { language, currentLangName } = useLanguage();
  const location = useLocation();
  const [translating, setTranslating] = useState(false);

  const origTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const origAttrMapRef = useRef<WeakMap<Element, Record<string, string>>>(new WeakMap());
  const memCacheRef = useRef<Record<string, Record<string, string>>>({});
  const inFlightRef = useRef<Set<string>>(new Set());
  const activeLangRef = useRef<Language>(language);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeLangRef.current = language;
  }, [language]);

  useEffect(() => {
    const getCache = (lang: Language) => {
      if (!memCacheRef.current[lang]) {
        memCacheRef.current[lang] = loadCache(lang);
      }
      return memCacheRef.current[lang];
    };

    const restoreEnglish = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const textNode = node as Text;
        const orig = origTextMapRef.current.get(textNode);
        if (orig !== undefined && textNode.nodeValue !== orig) {
          textNode.nodeValue = orig;
        }
        node = walker.nextNode();
      }
      const els = document.body.querySelectorAll('[placeholder], [aria-label], [title]');
      els.forEach((el) => {
        const attrs = origAttrMapRef.current.get(el);
        if (!attrs) return;
        for (const attr of ATTR_NAMES) {
          if (attrs[attr] !== undefined && el.getAttribute(attr) !== attrs[attr]) {
            el.setAttribute(attr, attrs[attr]);
          }
        }
      });
    };

    if (language === 'en') {
      restoreEnglish();
      setTranslating(false);
      return;
    }

    const applyTranslationToTextNode = (textNode: Text, origFull: string, translatedTrimmed: string) => {
      const leading = origFull.match(/^\s*/)?.[0] || '';
      const trailing = origFull.match(/\s*$/)?.[0] || '';
      const nextVal = `${leading}${translatedTrimmed}${trailing}`;
      if (textNode.nodeValue !== nextVal) {
        textNode.nodeValue = nextVal;
      }
    };

    const scanAndTranslate = async () => {
      const targetLang = activeLangRef.current;
      if (targetLang === 'en') return;
      const cache = getCache(targetLang);

      const textTargets: Array<{ node: Text; orig: string; key: string }> = [];
      const attrTargets: Array<{ el: Element; attr: (typeof ATTR_NAMES)[number]; key: string }> = [];
      const missingSet = new Set<string>();

      // 1. Walk visible text nodes (covers headings, labels, buttons, options, paragraphs, tables)
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (parent && !isInsideSkipped(parent)) {
          const curVal = textNode.nodeValue || '';
          const storedOrig = origTextMapRef.current.get(textNode);

          // If React updated this node to a fresh English string, track the new original
          const cachedForStored = storedOrig ? cache[storedOrig.trim()] : undefined;
          let origFull = storedOrig ?? curVal;
          if (storedOrig !== undefined && curVal.trim() !== storedOrig.trim() && curVal.trim() !== cachedForStored) {
            origFull = curVal;
            origTextMapRef.current.set(textNode, curVal);
          }

          const key = origFull.trim();
          if (!shouldSkipText(key, targetLang)) {
            if (storedOrig === undefined) {
              origTextMapRef.current.set(textNode, origFull);
            }
            const hit = cache[key];
            if (hit) {
              applyTranslationToTextNode(textNode, origFull, hit);
            } else if (!inFlightRef.current.has(`${targetLang}:${key}`)) {
              missingSet.add(key);
              textTargets.push({ node: textNode, orig: origFull, key });
            } else {
              textTargets.push({ node: textNode, orig: origFull, key });
            }
          }
        }
        node = walker.nextNode();
      }

      // 2. Scan form placeholders, aria-labels, and titles (never touches user-typed values!)
      const attrEls = document.body.querySelectorAll('input[placeholder], textarea[placeholder], [title], [aria-label]');
      attrEls.forEach((el) => {
        if (el.closest('[data-no-translate]')) return;
        let storedMap = origAttrMapRef.current.get(el);
        if (!storedMap) {
          storedMap = {};
          origAttrMapRef.current.set(el, storedMap);
        }
        for (const attr of ATTR_NAMES) {
          const curVal = el.getAttribute(attr);
          if (!curVal) continue;
          const prevOrig = storedMap[attr];
          const prevHit = prevOrig ? cache[prevOrig] : undefined;
          let orig = prevOrig ?? curVal;
          if (prevOrig !== undefined && curVal !== prevOrig && curVal !== prevHit) {
            orig = curVal;
            storedMap[attr] = curVal;
          }
          const key = orig.trim();
          if (!shouldSkipText(key, targetLang)) {
            if (storedMap[attr] === undefined) storedMap[attr] = key;
            const hit = cache[key];
            if (hit) {
              if (el.getAttribute(attr) !== hit) el.setAttribute(attr, hit);
            } else {
              if (!inFlightRef.current.has(`${targetLang}:${key}`)) missingSet.add(key);
              attrTargets.push({ el, attr, key });
            }
          }
        }
      });

      const missing = Array.from(missingSet);
      if (missing.length === 0) return;

      // Batch requests in chunks of 45 strings
      const BATCH_SIZE = 45;
      setTranslating(true);
      try {
        for (let i = 0; i < missing.length; i += BATCH_SIZE) {
          if (activeLangRef.current !== targetLang) break;
          const batch = missing.slice(i, i + BATCH_SIZE);
          batch.forEach((s) => inFlightRef.current.add(`${targetLang}:${s}`));
          try {
            const res = await translateTexts(batch, targetLang);
            const list = res.translations || [];
            batch.forEach((orig, idx) => {
              const translated = (list[idx] || '').trim();
              if (translated) cache[orig] = translated;
              inFlightRef.current.delete(`${targetLang}:${orig}`);
            });
            saveCache(targetLang, cache);

            if (activeLangRef.current === targetLang) {
              textTargets.forEach((t) => {
                const hit = cache[t.key];
                if (hit && t.node.isConnected) {
                  applyTranslationToTextNode(t.node, t.orig, hit);
                }
              });
              attrTargets.forEach((a) => {
                const hit = cache[a.key];
                if (hit && a.el.isConnected && a.el.getAttribute(a.attr) !== hit) {
                  a.el.setAttribute(a.attr, hit);
                }
              });
            }
          } catch {
            batch.forEach((s) => inFlightRef.current.delete(`${targetLang}:${s}`));
          }
        }
      } finally {
        if (activeLangRef.current === targetLang) setTranslating(false);
      }
    };

    const scheduleScan = (delay = 220) => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = window.setTimeout(() => {
        void scanAndTranslate();
      }, delay);
    };

    // Immediate scan on route or language change
    scheduleScan(80);

    // Watch for dynamically rendered forms, modals, tabs, and Firestore data
    const observer = new MutationObserver((mutations) => {
      const relevant = mutations.some(
        (m) => m.addedNodes.length > 0 && !(m.target instanceof Element && m.target.closest('[data-no-translate]')),
      );
      if (relevant) scheduleScan(320);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    };
  }, [language, location.pathname]);

  if (!translating || language === 'en') return null;

  return (
    <div
      data-no-translate
      className="fixed bottom-4 left-4 z-40 bg-[#174D32] text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-lg pointer-events-none no-print"
    >
      {currentLangName}...
    </div>
  );
}
