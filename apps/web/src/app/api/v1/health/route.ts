import { NextResponse } from 'next/server';

/** Sin sesión: lo usan los monitores y la app móvil para saber si la API responde. */
export function GET() {
  return NextResponse.json({ ok: true, api: 'v1' });
}
