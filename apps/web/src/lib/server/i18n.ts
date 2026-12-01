import 'server-only';
import { cookies, headers } from 'next/headers';
import { createTranslator, parseAcceptLanguage, resolveLocale, type Locale, type Translate } from '@app/i18n';

export const LOCALE_COOKIE = 'locale';

/**
 * Idioma de la petición (directrices, sección 8): elección guardada (cookie, que se sincroniza con
 * el perfil al iniciar sesión) → idioma del navegador → idioma por defecto.
 */
export async function getLocale(): Promise<Locale> {
  const [store, h] = await Promise.all([cookies(), headers()]);
  return resolveLocale([store.get(LOCALE_COOKIE)?.value, ...parseAcceptLanguage(h.get('accept-language'))]);
}

export async function getT(): Promise<{ locale: Locale; t: Translate }> {
  const locale = await getLocale();
  return { locale, t: createTranslator(locale) };
}
