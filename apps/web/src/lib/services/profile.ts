import 'server-only';
import { AppError, updateMyLocaleInput, type Me } from '@app/core';
import { getProfile, updateMyLocale, type DbClient } from '@app/db';
import type { CurrentUser } from '@app/auth';
import { isLocale } from '@app/i18n';
import { validate } from './validate';

export async function getMeService(db: DbClient, user: CurrentUser): Promise<Me> {
  return getProfile(db, user.id);
}

export async function updateMyLocaleService(db: DbClient, user: CurrentUser, input: unknown): Promise<Me> {
  const { locale } = validate(updateMyLocaleInput, input);
  if (!isLocale(locale)) throw new AppError('errors.company.localeDisabled', 422);
  await updateMyLocale(db, user.id, locale);
  return getProfile(db, user.id);
}
