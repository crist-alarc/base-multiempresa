/**
 * Dinero (directrices, sección 9).
 *
 * - Los montos se guardan SIEMPRE como enteros en la unidad mínima de su moneda
 *   (pesos para CLP, centavos para USD). Nunca `float` para montos.
 * - La moneda define los decimales; el idioma de quien mira define los separadores.
 *   Un monto en CLP se ve "$12.000" en es-CL y "CLP 12,000" en en-US.
 * - Agregar una moneda: sumarla aquí y en la tabla `currencies` con una migración
 *   (un test de la base comprueba que ambas listas coinciden).
 */
export class InvalidAmountError extends Error {
  readonly code = 'errors.money.invalid';
}

export interface CurrencyInfo {
  /** Código ISO 4217. */
  code: string;
  /** Decimales de la moneda (ISO 4217): 0 para CLP, 2 para USD. */
  minorUnits: number;
}

export const CURRENCIES = {
  CLP: { code: 'CLP', minorUnits: 0 },
  USD: { code: 'USD', minorUnits: 2 },
  EUR: { code: 'EUR', minorUnits: 2 },
  ARS: { code: 'ARS', minorUnits: 2 },
  BRL: { code: 'BRL', minorUnits: 2 },
  COP: { code: 'COP', minorUnits: 2 },
  MXN: { code: 'MXN', minorUnits: 2 },
  PEN: { code: 'PEN', minorUnits: 2 },
} as const satisfies Record<string, CurrencyInfo>;

export type CurrencyCode = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as [CurrencyCode, ...CurrencyCode[]];
export const DEFAULT_CURRENCY: CurrencyCode = 'CLP';

export function isCurrencyCode(value: string): value is CurrencyCode {
  return Object.hasOwn(CURRENCIES, value);
}

export function currencyInfo(currency: string): CurrencyInfo {
  if (!isCurrencyCode(currency)) throw new Error(`Moneda no habilitada: ${currency}`);
  return CURRENCIES[currency];
}

/** Un monto con su moneda. `amount` va en la unidad mínima (entero). */
export interface Money {
  amount: number;
  currency: CurrencyCode;
}

function assertMinorAmount(amount: number): void {
  if (!Number.isSafeInteger(amount)) {
    throw new InvalidAmountError(`El monto debe ser un entero en la unidad mínima de la moneda: ${amount}`);
  }
}

/** Muestra un monto guardado (entero en unidad mínima) según el idioma de quien lo ve. */
export function formatMoney(amount: number, currency: string, locale: string): string {
  assertMinorAmount(amount);
  const { code, minorUnits } = currencyInfo(currency);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: minorUnits,
    maximumFractionDigits: minorUnits,
  }).format(amount / 10 ** minorUnits);
}

function separators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  return {
    group: parts.find((p) => p.type === 'group')?.value ?? ',',
    decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
  };
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Convierte lo que escribió una persona ("$12.000", "12,50") al entero que se guarda.
 * Lee los separadores del idioma de quien escribe. Sin aritmética de punto flotante.
 */
export function parseMoney(input: string, currency: string, locale: string): number {
  const { minorUnits } = currencyInfo(currency);
  const { group, decimal } = separators(locale);
  const cleaned = input
    .replace(/[\s  ]/g, '')
    .replace(/[^\d.,-]/g, '')
    .replace(new RegExp(escapeRegExp(group), 'g'), '');
  const [whole = '', fraction = '', ...rest] = cleaned.split(decimal);
  if (rest.length > 0 || !/^\d+$/.test(whole) || !/^\d*$/.test(fraction) || fraction.length > minorUnits) {
    throw new InvalidAmountError(`Monto no válido: ${input}`);
  }
  const amount = Number(whole) * 10 ** minorUnits + Number(fraction.padEnd(minorUnits, '0') || '0');
  assertMinorAmount(amount);
  return amount;
}

/** Suma montos de la misma moneda. Mezclar monedas es un error: se convierten antes, explícitamente. */
export function sumMoney(items: readonly Money[], currency: CurrencyCode): Money {
  let amount = 0;
  for (const item of items) {
    if (item.currency !== currency) throw new Error(`No se pueden sumar ${item.currency} y ${currency}`);
    amount += item.amount;
  }
  assertMinorAmount(amount);
  return { amount, currency };
}

/**
 * Porcentaje de un monto, redondeado a la unidad mínima (mitad hacia arriba).
 * `basisPoints`: centésimas de porcentaje (1250 = 12,5 %), para no usar decimales.
 */
export function percentOf(amount: number, basisPoints: number): number {
  assertMinorAmount(amount);
  if (!Number.isInteger(basisPoints)) throw new InvalidAmountError('El porcentaje va en puntos básicos enteros');
  return Math.round((amount * basisPoints) / 10_000);
}
