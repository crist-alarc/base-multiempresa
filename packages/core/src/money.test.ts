import { describe, expect, it } from 'vitest';
import { formatMoney, InvalidAmountError, parseMoney, percentOf, sumMoney } from './money';

const nbsp = (s: string) => s.replace(/[  ]/g, ' ');

describe('formatMoney', () => {
  it('CLP sin decimales con separadores de Chile', () => {
    expect(nbsp(formatMoney(12000, 'CLP', 'es-CL'))).toBe('$12.000');
  });
  it('USD en centavos', () => {
    expect(formatMoney(123456, 'USD', 'en-US')).toBe('$1,234.56');
  });
  it('la moneda define los decimales y el idioma los separadores', () => {
    expect(nbsp(formatMoney(150, 'EUR', 'es-CL'))).toContain('1,50');
  });
  it('rechaza montos no enteros', () => {
    expect(() => formatMoney(10.5, 'CLP', 'es-CL')).toThrow(InvalidAmountError);
  });
  it('rechaza monedas no habilitadas', () => {
    expect(() => formatMoney(1, 'XYZ', 'es-CL')).toThrow();
  });
});

describe('parseMoney', () => {
  it('lee pesos chilenos con puntos de miles', () => {
    expect(parseMoney('$12.000', 'CLP', 'es-CL')).toBe(12000);
  });
  it('lee decimales según el idioma', () => {
    expect(parseMoney('12,50', 'USD', 'es-CL')).toBe(1250);
    expect(parseMoney('1,234.5', 'USD', 'en-US')).toBe(123450);
  });
  it('no acepta más decimales que la moneda', () => {
    expect(() => parseMoney('12,5', 'CLP', 'es-CL')).toThrow(InvalidAmountError);
    expect(() => parseMoney('1.234', 'USD', 'en-US')).toThrow(InvalidAmountError);
  });
  it('no acepta texto', () => {
    expect(() => parseMoney('abc', 'CLP', 'es-CL')).toThrow(InvalidAmountError);
  });
});

describe('sumMoney y percentOf', () => {
  it('suma solo la misma moneda', () => {
    expect(sumMoney([{ amount: 100, currency: 'CLP' }, { amount: 50, currency: 'CLP' }], 'CLP').amount).toBe(150);
    expect(() => sumMoney([{ amount: 1, currency: 'USD' }], 'CLP')).toThrow();
  });
  it('porcentaje en puntos básicos, redondeado', () => {
    expect(percentOf(10000, 1250)).toBe(1250);
    expect(percentOf(999, 5000)).toBe(500);
  });
});
