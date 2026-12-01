import type { Me } from '@app/core';
import type { DbClient } from '../client';
import { toAppError } from '../errors';

export async function getProfile(db: DbClient, userId: string): Promise<Me> {
  const { data, error } = await db.from('profiles').select('id, email, full_name, locale').eq('id', userId).single();
  if (error) throw toAppError(error);
  return { id: data.id, email: data.email, fullName: data.full_name, locale: data.locale };
}

export async function updateMyLocale(db: DbClient, userId: string, locale: string): Promise<void> {
  const { error } = await db.from('profiles').update({ locale }).eq('id', userId);
  if (error) throw toAppError(error);
}
