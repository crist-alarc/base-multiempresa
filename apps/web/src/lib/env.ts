import type { DbConfig } from '@app/db';

/** Configuración pública de Supabase (la seguridad la da RLS, no esconder estas claves). */
export function dbConfig(): DbConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver apps/web/.env.example)');
  }
  return { url, publishableKey };
}
