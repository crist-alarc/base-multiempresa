import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { getLocales } from 'expo-localization';
import { createTranslator, resolveLocale, type Locale, type Translate } from '@app/i18n';
import { setApiLocale } from './services';

type I18n = { locale: Locale; t: Translate; setPreferred: (locale: string | null) => void };

const I18nContext = createContext<I18n | null>(null);

/**
 * Idioma en el móvil (directrices, sección 8): preferencia del perfil → idiomas del teléfono →
 * idioma por defecto. Mismos textos y mismo traductor que la web.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [preferred, setPreferred] = useState<string | null>(null);
  const value = useMemo<I18n>(() => {
    const locale = resolveLocale([preferred, ...getLocales().map((l) => l.languageTag)]);
    setApiLocale(locale);
    return { locale, t: createTranslator(locale), setPreferred };
  }, [preferred]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n fuera de I18nProvider');
  return ctx;
}
