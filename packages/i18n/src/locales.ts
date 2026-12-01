import { esCL } from './messages/es-CL';
import { enUS } from './messages/en-US';
import type { Messages } from './types';

/**
 * Idiomas habilitados. Agregar uno: crear `messages/<código>.ts` (tipado con `Messages`), sumarlo aquí
 * y en la tabla `locales` con una migración. Una variante regional puede reutilizar otra:
 * `const esMX: Messages = { ...esCL, app: { ...esCL.app, name: '…' } }`.
 */
export const MESSAGES = {
  'es-CL': esCL,
  'en-US': enUS,
} as const satisfies Record<string, Messages>;

export type Locale = keyof typeof MESSAGES;
export const SUPPORTED_LOCALES = Object.keys(MESSAGES) as [Locale, ...Locale[]];
export const DEFAULT_LOCALE: Locale = 'es-CL';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && Object.hasOwn(MESSAGES, value);
}

/**
 * Elige el idioma: el primer candidato soportado, exacto o del mismo idioma ("es-AR" → "es-CL").
 * Orden recomendado de candidatos: preferencia del usuario → idioma de la empresa →
 * navegador/teléfono → DEFAULT_LOCALE.
 */
export function resolveLocale(candidates: ReadonlyArray<string | null | undefined>): Locale {
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (isLocale(candidate)) return candidate;
    const language = candidate.toLowerCase().split(/[-_]/)[0];
    const sameLanguage = SUPPORTED_LOCALES.find((l) => l.split('-')[0] === language);
    if (sameLanguage) return sameLanguage;
  }
  return DEFAULT_LOCALE;
}

/** Idiomas de la cabecera Accept-Language, en orden de preferencia. */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return { tag: tag.trim(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter((x) => x.tag && x.tag !== '*' && !Number.isNaN(x.q))
    .sort((a, b) => b.q - a.q)
    .map((x) => x.tag);
}

/**
 * Texto de un catálogo de la plataforma guardado por idioma (jsonb {"es-CL": "...", "en-US": "..."}).
 * Si falta el idioma pedido, usa el del mismo idioma, luego el por defecto y luego cualquiera.
 */
export function localized(texts: Record<string, string> | null | undefined, locale: string): string {
  if (!texts) return '';
  const direct = texts[locale];
  if (direct) return direct;
  const language = locale.split('-')[0];
  const sameLanguage = Object.keys(texts).find((k) => k.split('-')[0] === language);
  return (sameLanguage && texts[sameLanguage]) || texts[DEFAULT_LOCALE] || Object.values(texts)[0] || '';
}
