import { AppError, isErrorKey } from '@app/core';

type PgErrorLike = { message?: string; code?: string } | null | undefined;

/**
 * Convierte un error de PostgreSQL/PostgREST en un AppError con clave de traducción.
 * Las funciones SQL lanzan directamente la clave ('errors.…'); el resto se mapea por código.
 */
export function toAppError(error: PgErrorLike): AppError {
  const message = error?.message ?? '';
  if (isErrorKey(message)) return new AppError(message, 400);
  switch (error?.code) {
    case '23505':
      return new AppError('errors.db.duplicate', 409);
    case '42501':
      return new AppError('errors.auth.forbidden', 403);
    case 'PGRST116':
      return new AppError('errors.db.notFound', 404);
    case '23503':
    case '23514':
    case '22P02':
      return new AppError('errors.validation.invalid', 400);
    default:
      return new AppError('errors.unexpected', 500);
  }
}
