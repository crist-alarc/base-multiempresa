import type { Company, CreateCompanyInput, CurrencyCode } from '@app/core';
import type { DbClient } from '../client';
import { toAppError } from '../errors';

/** Empresas donde el usuario actual es miembro, con su rol. */
export async function listMyCompanies(db: DbClient, userId: string): Promise<Company[]> {
  const { data, error } = await db
    .from('memberships')
    .select('role, companies!inner(id, name, slug, country_code, currency, default_locale, timezone)')
    .eq('user_id', userId)
    .order('created_at');
  if (error) throw toAppError(error);
  return data.map(({ role, companies: c }) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    countryCode: c.country_code,
    currency: c.currency as CurrencyCode,
    defaultLocale: c.default_locale,
    timezone: c.timezone,
    role,
  }));
}

/** Alta atómica (organización + empresa + dueño + sucursal) con la RPC de la base. */
export async function createCompany(db: DbClient, input: CreateCompanyInput): Promise<string> {
  const { data, error } = await db.rpc('app_create_company', {
    p_name: input.name,
    p_country_code: input.countryCode,
    ...(input.currency ? { p_currency: input.currency } : {}),
    ...(input.locale ? { p_locale: input.locale } : {}),
    ...(input.timezone ? { p_timezone: input.timezone } : {}),
  });
  if (error) throw toAppError(error);
  return data;
}
