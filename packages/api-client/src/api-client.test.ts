import { describe, expect, it } from 'vitest';
import { ApiError, createApiClient } from './index';

function fakeFetch(status: number, body: unknown, seen: { url?: string; headers?: Record<string, string> } = {}) {
  return (async (url: string, init?: RequestInit) => {
    seen.url = url;
    seen.headers = init?.headers as Record<string, string>;
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}

describe('cliente de la API', () => {
  it('envía el token y el idioma, y valida la respuesta', async () => {
    const seen: { url?: string; headers?: Record<string, string> } = {};
    const me = { id: '7d7e3f0e-1c2b-4a5d-9e8f-0a1b2c3d4e5f', email: 'a@b.cl', fullName: null, locale: 'es-CL' };
    const api = createApiClient({
      baseUrl: 'https://app.test/',
      getAccessToken: async () => 'tok',
      getLocale: () => 'en-US',
      fetch: fakeFetch(200, me, seen),
    });
    await expect(api.me()).resolves.toEqual(me);
    expect(seen.url).toBe('https://app.test/api/v1/me');
    expect(seen.headers).toMatchObject({ Authorization: 'Bearer tok', 'Accept-Language': 'en-US' });
  });

  it('convierte los errores del servidor en claves de traducción', async () => {
    const api = createApiClient({
      baseUrl: 'https://app.test',
      getAccessToken: async () => null,
      fetch: fakeFetch(401, { error: { key: 'errors.auth.required' } }),
    });
    await expect(api.listCompanies()).rejects.toMatchObject({ key: 'errors.auth.required', status: 401 });
  });

  it('una respuesta con otra forma es un error, no datos a medias', async () => {
    const api = createApiClient({
      baseUrl: 'https://app.test',
      getAccessToken: async () => 't',
      fetch: fakeFetch(200, [{ id: 'no-uuid' }]),
    });
    await expect(api.listCompanies()).rejects.toBeInstanceOf(ApiError);
  });
});
