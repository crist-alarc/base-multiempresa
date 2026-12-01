import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { can, canAssignRole } from './roles';
import { createCompanyInput, fieldErrors } from './contracts';
import { formatDateTime, isValidTimezone, localDate } from './time';
import { COUNTRIES } from './countries';
import { CURRENCIES } from './money';

describe('permisos', () => {
  it('cada rol tiene su alcance', () => {
    expect(can('owner', 'company.billing')).toBe(true);
    expect(can('admin', 'company.billing')).toBe(false);
    expect(can('member', 'members.manage')).toBe(false);
    expect(can('viewer', 'company.read')).toBe(true);
    expect(can(null, 'company.read')).toBe(false);
  });
  it('solo un dueño asigna el rol de dueño', () => {
    expect(canAssignRole('owner', 'owner')).toBe(true);
    expect(canAssignRole('admin', 'owner')).toBe(false);
    expect(canAssignRole('admin', 'member')).toBe(true);
    expect(canAssignRole('member', 'viewer')).toBe(false);
  });
});

describe('contratos', () => {
  it('los errores de validación son claves de traducción', () => {
    const result = createCompanyInput.safeParse({ name: 'A', countryCode: 'XX' });
    expect(result.success).toBe(false);
    const errors = fieldErrors((result as { error: z.ZodError }).error);
    expect(errors.name).toBe('errors.validation.tooShort');
    expect(errors.countryCode).toBe('errors.validation.notAllowed');
  });
  it('cada país apunta a una moneda habilitada', () => {
    for (const country of Object.values(COUNTRIES)) {
      expect(CURRENCIES[country.defaultCurrency]).toBeDefined();
      expect(isValidTimezone(country.defaultTimezone)).toBe(true);
    }
  });
});

describe('horas', () => {
  it('muestra en la zona de la empresa, aunque se guarde en UTC', () => {
    // 2026-01-15 03:30 UTC = 2026-01-15 00:30 en Santiago (verano, UTC-3)
    expect(localDate(new Date('2026-01-15T03:30:00Z'), 'America/Santiago')).toBe('2026-01-15');
    // 2026-07-15 03:30 UTC = 2026-07-14 23:30 en Santiago (invierno, UTC-4)
    expect(localDate(new Date('2026-07-15T03:30:00Z'), 'America/Santiago')).toBe('2026-07-14');
  });
  it('el idioma solo cambia el formato', () => {
    const d = '2026-03-10T15:00:00Z';
    const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
    expect(formatDateTime(d, 'America/Santiago', 'es-CL', opts)).toBe(formatDateTime(d, 'America/Santiago', 'en-US', opts));
  });
  it('rechaza zonas horarias inventadas', () => {
    expect(isValidTimezone('Marte/Base')).toBe(false);
  });
});
