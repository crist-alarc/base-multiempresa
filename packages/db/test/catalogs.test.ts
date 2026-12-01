import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COUNTRIES, CURRENCIES } from '@app/core';
import { SUPPORTED_LOCALES } from '@app/i18n';
import { createTestDatabase, type TestDatabase } from './db';

/** Los catálogos de la base y los del código deben coincidir (ADR 0002). */
let db: TestDatabase;
beforeAll(async () => {
  db = await createTestDatabase();
});
afterAll(async () => {
  await db?.drop();
});

describe('catálogos', () => {
  it('monedas', async () => {
    const { rows } = await db.pool.query<{ code: string; minor_units: number }>(
      `select code, minor_units from currencies where enabled order by code`,
    );
    const fromCode = Object.values(CURRENCIES)
      .map((c) => ({ code: c.code, minor_units: c.minorUnits }))
      .sort((a, b) => a.code.localeCompare(b.code));
    expect(rows).toEqual(fromCode);
  });

  it('idiomas', async () => {
    const { rows } = await db.pool.query<{ code: string }>(`select code from locales where enabled order by code`);
    expect(rows.map((r) => r.code)).toEqual([...SUPPORTED_LOCALES].sort());
  });

  it('países', async () => {
    const { rows } = await db.pool.query(
      `select code, default_currency, default_locale, default_timezone from countries where enabled order by code`,
    );
    expect(rows).toEqual(
      Object.values(COUNTRIES).map((c) => ({
        code: c.code,
        default_currency: c.defaultCurrency,
        default_locale: c.defaultLocale,
        default_timezone: c.defaultTimezone,
      })),
    );
  });
});
