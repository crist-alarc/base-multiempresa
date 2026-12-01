import { IntlMessageFormat } from 'intl-messageformat';
import { DEFAULT_LOCALE, isLocale, MESSAGES, type Locale } from './locales';
import type { MessageKey } from './types';

export type TranslationValues = Record<string, string | number | Date>;
export type Translate = (key: MessageKey, values?: TranslationValues) => string;

function lookup(messages: unknown, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

const cache = new Map<string, IntlMessageFormat>();

/**
 * Traductor para un idioma. Funciona igual en el servidor, la web y la app móvil (solo usa `Intl`).
 * Si una clave faltara en un idioma, usa el idioma por defecto; si no existe, devuelve la clave.
 */
export function createTranslator(locale: string): Translate {
  const lang: Locale = isLocale(locale) ? locale : DEFAULT_LOCALE;
  return (key, values) => {
    const source = lookup(MESSAGES[lang], key) ?? lookup(MESSAGES[DEFAULT_LOCALE], key);
    if (source === undefined) return key;
    const cacheKey = `${lang}\u0000${key}`;
    let format = cache.get(cacheKey);
    if (!format) {
      format = new IntlMessageFormat(source, lang);
      cache.set(cacheKey, format);
    }
    return String(format.format(values));
  };
}

/** Traduce una clave de error que viene del servidor (texto libre desconocido → error genérico). */
export function translateError(t: Translate, key: string | null | undefined, values?: TranslationValues): string {
  if (key && key.startsWith('errors.')) {
    const text = t(key as MessageKey, values);
    if (text !== key) return text;
  }
  return t('errors.unexpected');
}
