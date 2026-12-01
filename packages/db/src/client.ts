/**
 * Único punto donde se crea el cliente de Supabase (directrices, sección 4.3).
 * Las pantallas y @app/core nunca importan supabase-js: usan los repositorios de este paquete.
 *
 * Tres formas, según quién llama:
 * - Web (Server Components, Server Actions, proxy.ts): sesión en cookies → `createCookieDbClient`.
 * - API v1 llamada desde la app móvil: token en `Authorization: Bearer` → `createBearerDbClient`.
 * - App móvil leyendo directo con RLS: sesión en almacenamiento seguro → `createDeviceDbClient`.
 * En las tres, las consultas pasan por RLS con la clave PÚBLICA. La clave secreta solo en el servidor.
 */
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type DbClient = SupabaseClient<Database>;

export type DbConfig = {
  url: string;
  /** Clave pública (publishable). Nunca la secreta fuera del servidor. */
  publishableKey: string;
};

export type CookieToSet = { name: string; value: string; options?: Record<string, unknown> };

/** Adaptador de cookies: lo implementa el framework web. */
export type CookieAdapter = {
  getAll(): Array<{ name: string; value: string }>;
  setAll(cookies: CookieToSet[]): void;
};

/** Almacenamiento de la sesión en el dispositivo (ej. expo-secure-store). */
export type SessionStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export function createCookieDbClient(config: DbConfig, cookies: CookieAdapter): DbClient {
  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll: () => cookies.getAll(),
      setAll: (toSet) => cookies.setAll(toSet as CookieToSet[]),
    },
  });
}

export function createBearerDbClient(config: DbConfig, accessToken: string): DbClient {
  return createClient<Database>(config.url, config.publishableKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function createDeviceDbClient(config: DbConfig, storage: SessionStorage): DbClient {
  return createClient<Database>(config.url, config.publishableKey, {
    auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
}

/**
 * Cliente con la clave SECRETA: salta RLS. Solo en el servidor y solo después de validar permisos
 * en el código (ej. tareas programadas). Nunca en el navegador ni en la app móvil.
 */
export function createServiceDbClient(config: DbConfig, secretKey: string): DbClient {
  return createClient<Database>(config.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
