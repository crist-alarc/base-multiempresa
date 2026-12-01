/**
 * Países habilitados (ISO 3166-1) con sus valores por defecto. Una empresa elige país y desde ahí se
 * proponen moneda, idioma y zona horaria; todo se puede cambiar después (directrices, sección 8).
 * Agregar un país: sumarlo aquí y en la tabla `countries` con una migración.
 */
import type { CurrencyCode } from './money';

export interface CountryInfo {
  code: string;
  defaultCurrency: CurrencyCode;
  defaultLocale: string;
  defaultTimezone: string;
}

export const COUNTRIES = {
  CL: { code: 'CL', defaultCurrency: 'CLP', defaultLocale: 'es-CL', defaultTimezone: 'America/Santiago' },
} as const satisfies Record<string, CountryInfo>;

export type CountryCode = keyof typeof COUNTRIES;
export const COUNTRY_CODES = Object.keys(COUNTRIES) as [CountryCode, ...CountryCode[]];
export const DEFAULT_COUNTRY: CountryCode = 'CL';

export function isCountryCode(value: string): value is CountryCode {
  return Object.hasOwn(COUNTRIES, value);
}
