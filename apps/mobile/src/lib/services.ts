import { createApiClient } from '@app/api-client';
import { getAccessToken } from '@app/auth';
import { createDeviceDbClient } from '@app/db';
import { apiUrl, dbConfig } from './env';
import { secureStorage } from './secure-storage';

/** Supabase en el dispositivo: sesión y lecturas simples con RLS. */
export const db = createDeviceDbClient(dbConfig, secureStorage);

let currentLocale = 'es-CL';
export const setApiLocale = (locale: string) => {
  currentLocale = locale;
};

/** API v1 de la web: toda operación con lógica de negocio pasa por aquí (directrices, sección 4.2). */
export const api = createApiClient({
  baseUrl: apiUrl,
  getAccessToken: () => getAccessToken(db),
  getLocale: () => currentLocale,
});
