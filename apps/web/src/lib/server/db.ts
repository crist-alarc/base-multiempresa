import 'server-only';
import { cookies } from 'next/headers';
import { createCookieDbClient, type DbClient } from '@app/db';
import { dbConfig } from '../env';

/** Cliente con la sesión de la web (cookies). Para Server Components y Server Actions. */
export async function getCookieDb(): Promise<DbClient> {
  const store = await cookies();
  return createCookieDbClient(dbConfig(), {
    getAll: () => store.getAll(),
    setAll: (toSet) => {
      try {
        for (const { name, value, options } of toSet) store.set(name, value, options);
      } catch {
        // En Server Components no se pueden escribir cookies; proxy.ts renueva la sesión.
      }
    },
  });
}
