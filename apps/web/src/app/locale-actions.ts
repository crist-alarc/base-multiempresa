'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@app/auth';
import { isLocale } from '@app/i18n';
import { getCookieDb } from '@/lib/server/db';
import { LOCALE_COOKIE } from '@/lib/server/i18n';
import { updateMyLocaleService } from '@/lib/services/profile';

/** Cambia el idioma: se guarda en una cookie y, si hay sesión, en el perfil (lo ve también el móvil). */
export async function changeLocale(formData: FormData): Promise<void> {
  const locale = formData.get('locale');
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  const db = await getCookieDb();
  const user = await getCurrentUser(db);
  if (user) await updateMyLocaleService(db, user, { locale });
  revalidatePath('/', 'layout');
}
