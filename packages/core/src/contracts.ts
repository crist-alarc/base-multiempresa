/**
 * Contratos de la API v1 (directrices, sección 4): los mismos esquemas Zod validan en el servidor y
 * tipan el cliente (`@app/api-client`) que usan la web y la app móvil.
 *
 * Los esquemas NO llevan mensajes en un idioma: `fieldErrors()` convierte cada problema en una clave
 * `errors.validation.*` que el cliente traduce.
 */
import { z } from 'zod';
import { COUNTRY_CODES } from './countries';
import { CURRENCY_CODES } from './money';
import { COMPANY_ROLES } from './roles';
import { isValidTimezone } from './time';
import type { ErrorKey } from './errors';

export const localeSchema = z.string().regex(/^[a-z]{2}-[A-Z]{2}$/);
export const timezoneSchema = z.string().refine(isValidTimezone);

export const createCompanyInput = z.object({
  name: z.string().trim().min(2).max(120),
  countryCode: z.enum(COUNTRY_CODES),
  currency: z.enum(CURRENCY_CODES).optional(),
  locale: localeSchema.optional(),
  timezone: timezoneSchema.optional(),
});
export type CreateCompanyInput = z.infer<typeof createCompanyInput>;

export const companySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  countryCode: z.string(),
  currency: z.enum(CURRENCY_CODES),
  defaultLocale: z.string(),
  timezone: z.string(),
  role: z.enum(COMPANY_ROLES),
});
export type Company = z.infer<typeof companySchema>;

export const meSchema = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
  fullName: z.string().nullable(),
  locale: z.string().nullable(),
});
export type Me = z.infer<typeof meSchema>;

export const updateMyLocaleInput = z.object({ locale: localeSchema });

/** Clave de traducción para cada problema de validación, por campo. */
export function fieldErrors(error: z.ZodError): Record<string, ErrorKey> {
  const out: Record<string, ErrorKey> = {};
  for (const issue of error.issues) {
    const field = issue.path.join('.') || '_';
    if (out[field]) continue;
    switch (issue.code) {
      case 'too_small':
        out[field] = 'errors.validation.tooShort';
        break;
      case 'too_big':
        out[field] = 'errors.validation.tooLong';
        break;
      case 'invalid_value':
        out[field] = 'errors.validation.notAllowed';
        break;
      default:
        out[field] = 'errors.validation.invalid';
    }
  }
  return out;
}
