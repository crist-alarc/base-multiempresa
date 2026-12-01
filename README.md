# Base Multiempresa

Punto de partida para apps **multiempresa** en **web, Android e iOS**, con las mismas reglas técnicas de
Pidora: TypeScript, Supabase, Vercel, Next.js y Expo. Nace **multimoneda y multiidioma** (Chile, `CLP` y
`es-CL` por defecto).

- **Fuente de verdad:** [`docs/DIRECTRICES.md`](docs/DIRECTRICES.md)
- **Iniciar una app nueva:** [`docs/NUEVA-APP.md`](docs/NUEVA-APP.md)
- **Decisiones:** [`docs/adr/`](docs/adr) · **Estado:** [`docs/ESTADO.md`](docs/ESTADO.md)

## Qué trae

- Empresas, organizaciones, sucursales, membresías con roles, auditoría y RLS en todas las tablas, con tests.
- Países, monedas e idiomas como catálogos (base + código, comprobados por test).
- Textos en `es-CL` y `en-US`, errores con clave de traducción, montos enteros con formato por idioma.
- Web Next.js con login, panel de empresas, cambio de idioma y **API v1** (`/api/v1/me`, `/api/v1/companies`).
- App Expo con login, lista de empresas (vía API v1) y sesión cifrada en el dispositivo.
- CI con tipos, tests, tests de la base, build de la web y empaquetado del móvil.

## Estructura

```
apps/web               Next.js: páginas, servicios y API v1
apps/mobile            Expo (Android e iOS)
packages/core          Dinero, países, permisos, contratos Zod, fechas, errores
packages/i18n          Textos por idioma, traductor, elección de idioma
packages/db            Migraciones, tests de RLS, clientes de Supabase, repositorios
packages/auth          Autenticación (envuelve Supabase Auth)
packages/api-client    Cliente tipado de la API v1
packages/tokens        Colores, tipografías y espaciados (web y móvil)
packages/ui            Componentes web
packages/ui-native     Componentes móviles
packages/notifications Emails detrás de una interfaz propia
```

## Desarrollo

Requisitos: Node 22, pnpm 10, Docker (para Supabase local). Para el móvil: Expo Go o un emulador.

```bash
pnpm install
```

```bash
npx supabase start --workdir packages/db
```

```bash
npx supabase status --workdir packages/db -o env
```

Copiar `apps/web/.env.example` a `apps/web/.env.local` y `apps/mobile/.env.example` a `apps/mobile/.env` con
la URL y la clave pública que muestra el comando anterior.

```bash
pnpm dev
```

```bash
pnpm dev:mobile
```

## Pruebas

| Comando | Qué prueba |
|---|---|
| `pnpm typecheck` | Tipos en todos los paquetes |
| `pnpm test` | Lógica, textos de todos los idiomas, cliente de la API, emails |
| `pnpm test:db` | Migraciones y seguridad de la base. Necesita PostgreSQL en `TEST_DATABASE_URL` (por defecto `postgres://postgres:postgres@localhost:5432/postgres`) |
| `pnpm --filter @app/web e2e` | Flujos web con Playwright (app corriendo) |
| `pnpm --filter @app/mobile export:check` | Empaquetado Android e iOS |

## Base de datos

- Cambios **solo con migraciones** en `packages/db/supabase/migrations/`.
- Después de cada migración: `pnpm --filter @app/db types` (con Supabase local) y revisar el Security Advisor.

## Despliegue

- **Web:** Vercel con *Root Directory* `apps/web`. Variables en `apps/web/.env.example`.
- **Móvil:** EAS Build y Submit desde `apps/mobile` (`eas.json`).
- **Base:** Supabase (región São Paulo), migraciones con `npx supabase db push`.
