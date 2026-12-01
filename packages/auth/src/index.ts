/**
 * Módulo propio de autenticación (directrices, sección 4.3). Toda la app usa estas funciones; solo
 * este archivo conoce Supabase Auth. Si se cambia de proveedor, se reemplaza este módulo y
 * `app.current_user_id()` en la base. Sirve igual para la web (cookies) y el móvil (dispositivo).
 */
import { AppError } from '@app/core';
import type { DbClient } from '@app/db';

export type CurrentUser = { id: string; email: string | null };

type AuthErrorLike = { code?: string } | null;

function authError(error: AuthErrorLike): AppError {
  switch (error?.code) {
    case 'invalid_credentials':
      return new AppError('errors.auth.invalidCredentials', 401);
    case 'user_already_exists':
      return new AppError('errors.db.duplicate', 409);
    default:
      return new AppError('errors.unexpected', 500);
  }
}

/** Usuario con sesión verificada contra el servidor de autenticación, o null. */
export async function getCurrentUser(db: DbClient, accessToken?: string): Promise<CurrentUser | null> {
  const { data, error } = await db.auth.getUser(accessToken);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}

export async function requireUser(db: DbClient, accessToken?: string): Promise<CurrentUser> {
  const user = await getCurrentUser(db, accessToken);
  if (!user) throw new AppError('errors.auth.required', 401);
  return user;
}

export async function signIn(db: DbClient, email: string, password: string): Promise<void> {
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw authError(error);
}

export async function signUp(
  db: DbClient,
  input: { email: string; password: string; fullName: string; redirectTo: string },
): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await db.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { full_name: input.fullName }, emailRedirectTo: input.redirectTo },
  });
  if (error) throw authError(error);
  return { needsConfirmation: !data.session };
}

export async function signOut(db: DbClient): Promise<void> {
  await db.auth.signOut();
}

/** Token de acceso de la sesión actual (lo usa el móvil para llamar a la API v1). */
export async function getAccessToken(db: DbClient): Promise<string | null> {
  const { data } = await db.auth.getSession();
  return data.session?.access_token ?? null;
}
