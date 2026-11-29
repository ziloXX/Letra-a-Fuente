import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { pt } from './pt';
import {
  DEFAULT_LOCALE,
  LOCALE_OPTIONS,
  type Locale,
  type Translations,
} from './types';

export { DEFAULT_LOCALE, LOCALE_OPTIONS, type Locale, type Translations };

export const TRANSLATIONS: Record<Locale, Translations> = {
  en,
  es,
  pt,
  fr,
  de,
};

const STORAGE_KEY = 'letra-a-fuente-lang';

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && saved in TRANSLATIONS) {
      return saved as Locale;
    }
  } catch {
    // noop
  }
  return DEFAULT_LOCALE;
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: TRANSLATIONS[DEFAULT_LOCALE],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);
  const t = TRANSLATIONS[locale];

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // noop
    }
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) {
      desc.setAttribute('content', t.meta.description);
    }
  }, [locale, t]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
