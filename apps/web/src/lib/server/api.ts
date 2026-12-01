import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { AppError, type ApiErrorBody } from '@app/core';
import { createBearerDbClient, createCookieDbClient, type DbClient } from '@app/db';
import { requireUser, type CurrentUser } from '@app/auth';
import { parseAcceptLanguage, resolveLocale, type Locale } from '@app/i18n';
import { dbConfig } from '../env';

export interface ApiContext {
  db: DbClient;
  user: CurrentUser;
  locale: Locale;
  request: NextRequest;
}

/**
 * Envoltura de cada ruta de la API v1 (directrices, sección 4.2):
 * - Acepta la sesión de la web (cookies) o un token `Authorization: Bearer` (app móvil).
 * - Todas las consultas pasan por RLS con la clave pública.
 * - Los errores salen como `{ error: { key } }`, con clave de traducción.
 */
export function apiRoute(handler: (ctx: ApiContext) => Promise<unknown>) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      const bearer = request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
      const db = bearer
        ? createBearerDbClient(dbConfig(), bearer)
        : createCookieDbClient(dbConfig(), { getAll: () => request.cookies.getAll(), setAll: () => {} });
      const user = await requireUser(db, bearer);
      const locale = resolveLocale(parseAcceptLanguage(request.headers.get('accept-language')));
      const result = await handler({ db, user, locale, request });
      return NextResponse.json(result ?? { ok: true });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export function errorResponse(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof AppError) {
    const fields = error.values.fields as unknown as ApiErrorBody['error']['fields'];
    return NextResponse.json({ error: { key: error.key, ...(fields ? { fields } : {}) } }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: { key: 'errors.unexpected' } }, { status: 500 });
}

export async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError('errors.validation.invalid', 400);
  }
}
