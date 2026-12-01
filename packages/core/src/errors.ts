/**
 * Errores de la app con CLAVE de traducción, nunca con texto en un idioma (directrices, sección 8).
 * El servidor (API, Server Actions, funciones SQL) devuelve la clave; cada cliente la traduce con
 * `@app/i18n` al idioma de quien mira.
 */
export type ErrorKey = `errors.${string}`;

export class AppError extends Error {
  constructor(
    readonly key: ErrorKey,
    readonly status: number = 400,
    readonly values: Record<string, string | number> = {},
  ) {
    super(key);
    this.name = 'AppError';
  }
}

/** Respuesta estándar de error de la API v1. */
export interface ApiErrorBody {
  error: { key: ErrorKey; values?: Record<string, string | number>; fields?: Record<string, ErrorKey> };
}

export function isErrorKey(value: unknown): value is ErrorKey {
  return typeof value === 'string' && /^errors\.[a-zA-Z0-9_.]+$/.test(value);
}
