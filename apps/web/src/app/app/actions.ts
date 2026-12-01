'use server';

import { revalidatePath } from 'next/cache';
import { AppError } from '@app/core';
import { requireUser } from '@app/auth';
import { getCookieDb } from '@/lib/server/db';
import { createCompanyService } from '@/lib/services/companies';

export type CreateCompanyState = { errorKey?: string; ok?: boolean };

/** Server Action delgada: solo llama al mismo servicio que usa POST /api/v1/companies. */
export async function createCompanyAction(_prev: CreateCompanyState, formData: FormData): Promise<CreateCompanyState> {
  try {
    const db = await getCookieDb();
    await requireUser(db);
    await createCompanyService(db, { name: formData.get('name'), countryCode: formData.get('countryCode') });
  } catch (error) {
    return { errorKey: error instanceof AppError ? error.key : 'errors.unexpected' };
  }
  revalidatePath('/app');
  return { ok: true };
}
