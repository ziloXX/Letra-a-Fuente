import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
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

function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in TRANSLATIONS;
}

/** Idioma del navegador si es uno de los disponibles (solo se usa en la primera visita). */
export function detectBrowserLocale(languages: readonly string[]): Locale | null {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split(/[-_]/)[0];
    if (isLocale(primary)) return primary;
  }
  return null;
}

export function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // sin acceso al almacenamiento: se usa el idioma del navegador o el predeterminado
  }
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  // Todos los idiomas preferidos, en orden; `language` queda como respaldo
  const preferred = [...(nav?.languages ?? []), ...(nav?.language ? [nav.language] : [])];
  return detectBrowserLocale(preferred) ?? DEFAULT_LOCALE;
}

function storeLocale(next: Locale): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // sin acceso al almacenamiento
  }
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
  const [locale, setLocale] = useState<Locale>(readStoredLocale);
  const t = TRANSLATIONS[locale];

  // Guarda el idioma elegido (y el detectado en la primera visita, para que no cambie solo)
  useEffect(() => {
    storeLocale(locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) {
      desc.setAttribute('content', t.meta.description);
    }
  }, [locale, t]);

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
