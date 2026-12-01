import { NextResponse, type NextRequest } from 'next/server';
import { createCookieDbClient } from '@app/db';
import { getCurrentUser } from '@app/auth';
import { dbConfig } from '@/lib/env';

/**
 * Antes de cada página: renueva la sesión (cookies) y manda al login si el panel no tiene sesión.
 * Los permisos reales se validan en los servicios y en la base (RLS). La API v1 se protege sola.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createCookieDbClient(dbConfig(), {
    getAll: () => request.cookies.getAll(),
    setAll: (toSet) => {
      for (const { name, value } of toSet) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
    },
  });
  const user = await getCurrentUser(db);
  if (!user && request.nextUrl.pathname.startsWith('/app')) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ['/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|webp)$).*)'],
};
