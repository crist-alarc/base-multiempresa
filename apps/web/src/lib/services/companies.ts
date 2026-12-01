import 'server-only';
import { createCompanyInput, type Company } from '@app/core';
import { createCompany, listMyCompanies, type DbClient } from '@app/db';
import type { CurrentUser } from '@app/auth';
import { validate } from './validate';

/**
 * Servicios: la ÚNICA puerta a cada operación de negocio (directrices, sección 4.2).
 * Los llaman las rutas de la API v1 (móvil) y las Server Actions (web), así nunca hay lógica que
 * exista solo en una de las dos.
 */
export async function listCompaniesService(db: DbClient, user: CurrentUser): Promise<Company[]> {
  return listMyCompanies(db, user.id);
}

export async function createCompanyService(db: DbClient, input: unknown): Promise<{ id: string }> {
  const data = validate(createCompanyInput, input);
  return { id: await createCompany(db, data) };
}
