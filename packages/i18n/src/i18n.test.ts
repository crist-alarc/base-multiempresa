import { describe, expect, it } from 'vitest';
import { parse, TYPE, type MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import {
  createTranslator,
  DEFAULT_LOCALE,
  localized,
  MESSAGES,
  parseAcceptLanguage,
  resolveLocale,
  SUPPORTED_LOCALES,
  translateError,
} from './index';

function flatten(obj: object, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') out[prefix + k] = v;
    else Object.assign(out, flatten(v as object, `${prefix}${k}.`));
  }
  return out;
}

function placeholders(elements: MessageFormatElement[], out = new Set<string>()): Set<string> {
  for (const el of elements) {
    if (el.type === TYPE.literal || el.type === TYPE.pound) continue;
    if ('value' in el && typeof el.value === 'string') out.add(el.value);
    if ('options' in el) for (const opt of Object.values(el.options)) placeholders(opt.value, out);
  }
  return out;
}

describe('catálogos de idiomas', () => {
  const base = flatten(MESSAGES[DEFAULT_LOCALE]);

  for (const locale of SUPPORTED_LOCALES) {
    it(`${locale}: mismas claves, ICU válido y mismas variables que el idioma base`, () => {
      const messages = flatten(MESSAGES[locale]);
      expect(Object.keys(messages).sort()).toEqual(Object.keys(base).sort());
      for (const [key, text] of Object.entries(messages)) {
        const own = [...placeholders(parse(text))].sort();
        const reference = [...placeholders(parse(base[key]!))].sort();
        expect(own, key).toEqual(reference);
        expect(text.trim(), key).not.toBe('');
      }
    });
  }
});

describe('traductor', () => {
  it('traduce con variables y plurales', () => {
    expect(createTranslator('es-CL')('auth.welcome', { name: 'Ana' })).toBe('Hola, Ana');
    expect(createTranslator('en-US')('companies.count', { count: 2 })).toBe('2 companies');
    expect(createTranslator('es-CL')('companies.count', { count: 1 })).toBe('1 empresa');
  });
  it('idioma desconocido → idioma por defecto', () => {
    expect(createTranslator('xx-XX')('common.save')).toBe('Guardar');
  });
  it('errores del servidor: clave conocida o genérico', () => {
    const t = createTranslator('en-US');
    expect(translateError(t, 'errors.auth.forbidden')).toBe("You don't have permission to do this.");
    expect(translateError(t, 'errors.no.existe')).toBe('Something went wrong. Please try again.');
    expect(translateError(t, 'texto libre')).toBe('Something went wrong. Please try again.');
  });
});

describe('elección del idioma', () => {
  it('respeta el orden y acepta el mismo idioma de otra región', () => {
    expect(resolveLocale([null, 'en-GB', 'es-CL'])).toBe('en-US');
    expect(resolveLocale(['es-AR'])).toBe('es-CL');
    expect(resolveLocale(['fr-FR', undefined])).toBe(DEFAULT_LOCALE);
  });
  it('lee Accept-Language por prioridad', () => {
    expect(parseAcceptLanguage('en;q=0.5, es-CL, fr;q=0.8')).toEqual(['es-CL', 'fr', 'en']);
  });
  it('textos de catálogo por idioma', () => {
    const texts = { 'es-CL': 'Plan base', 'en-US': 'Basic plan' };
    expect(localized(texts, 'en-US')).toBe('Basic plan');
    expect(localized(texts, 'es-MX')).toBe('Plan base');
    expect(localized(texts, 'fr-FR')).toBe('Plan base');
  });
});
