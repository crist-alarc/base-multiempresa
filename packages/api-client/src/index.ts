/**
 * Cliente tipado de la API v1 (directrices, sección 4.2). Lo usan la app móvil y, si conviene, la web
 * desde el navegador. Valida las respuestas con los mismos esquemas Zod que usa el servidor.
 */
import { z } from 'zod';
import {
  companySchema,
  isErrorKey,
  meSchema,
  type ApiErrorBody,
  type Company,
  type CreateCompanyInput,
  type ErrorKey,
  type Me,
} from '@app/core';

export class ApiError extends Error {
  constructor(
    readonly key: ErrorKey,
    readonly status: number,
    readonly fields: Record<string, ErrorKey> = {},
  ) {
    super(key);
    this.name = 'ApiError';
  }
}

export interface ApiClientOptions {
  /** URL de la app web, ej. https://miapp.vercel.app */
  baseUrl: string;
  /** Token de la sesión (Supabase). null = sin sesión. */
  getAccessToken: () => Promise<string | null>;
  /** Idioma de quien usa la app; el servidor lo usa para emails y textos generados. */
  getLocale?: () => string;
  fetch?: typeof fetch;
}

export function createApiClient(options: ApiClientOptions) {
  const doFetch = options.fetch ?? fetch;

  async function request<T>(method: string, path: string, schema: z.ZodType<T>, body?: unknown): Promise<T> {
    const token = await options.getAccessToken();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.getLocale) headers['Accept-Language'] = options.getLocale();
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const response = await doFetch(`${options.baseUrl.replace(/\/$/, '')}/api/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = (json as ApiErrorBody | null)?.error;
      throw new ApiError(isErrorKey(error?.key) ? error.key : 'errors.unexpected', response.status, error?.fields);
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new ApiError('errors.unexpected', response.status);
    return parsed.data;
  }

  return {
    me: (): Promise<Me> => request('GET', '/me', meSchema),
    updateMyLocale: (locale: string): Promise<Me> => request('PATCH', '/me', meSchema, { locale }),
    listCompanies: (): Promise<Company[]> => request('GET', '/companies', z.array(companySchema)),
    createCompany: (input: CreateCompanyInput): Promise<{ id: string }> =>
      request('POST', '/companies', z.object({ id: z.uuid() }), input),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
