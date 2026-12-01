# Estado del proyecto y traspaso

> Documento vivo para retomar el trabajo en una sesión nueva sin perder contexto.
> **Fuente de verdad:** `docs/DIRECTRICES.md`. Decisiones: `docs/adr/`.
> Última actualización: 2026-12-01 (creación de la base).

## 1. Dónde estamos

| Fase | Estado |
|---|---|
| 0 · Base | **Hecha.** Monorepo, multiempresa con RLS, i18n (es-CL, en-US), multimoneda, web + API v1, app Expo, CI. ADR 0001 y 0002 |
| 1 · Fundaciones de la app | [COMPLETAR al iniciar una app nueva] |

## 2. Decisiones del dueño, además de las directrices

1. (2026-12-01) Repositorio base `base-multiempresa` con directrices y un esqueleto que compila.
2. (2026-12-01) Next.js para la web y Expo para Android e iOS, compartiendo lógica, textos y tokens (no
   componentes).
3. (2026-12-01) Chile, `CLP` y `es-CL` por defecto; la app nace multimoneda y multiidioma.

## 3. Verificado

- `pnpm typecheck`, `pnpm test`, `pnpm test:db` en verde.
- `pnpm build` de la web y `expo export` para Android e iOS sin errores.
- E2E de humo (portada en dos idiomas, API v1 exige sesión, panel sin sesión → login).

## 4. Pendientes conocidos

- `packages/db/src/database.types.ts` se escribió a mano con la forma de `supabase gen types`; regenerarlo
  con Supabase local en la primera migración de la app.
- Iconos y splash de la app móvil, eliminación de cuenta, push y enlaces universales: fase de tiendas.
- E2E con sesión (crear empresa desde la web) cuando el CI levante Supabase local.

## 5. Cómo retomar

1. Leer `docs/DIRECTRICES.md` y este archivo.
2. `pnpm install` y los comandos del README.
3. Seguir con la fase en curso según la tabla de arriba.
