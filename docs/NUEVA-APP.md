# Cómo iniciar una app nueva desde esta base

## 1. Crear el repositorio

1. En GitHub, **Use this template** (o crear un repo vacío y subir una copia de este, sin su historial).
2. Clonar y ejecutar `pnpm install`.

## 2. Darle identidad

| Qué | Dónde |
|---|---|
| Nombre del proyecto | `package.json` (raíz), `README.md`, cabecera de `docs/DIRECTRICES.md` |
| Nombre visible | `packages/i18n/src/messages/*.ts` → `app.name` y `app.tagline` |
| App móvil | `apps/mobile/app.json`: `name`, `slug`, `scheme`, `ios.bundleIdentifier`, `android.package` (no se cambian después de publicar); `apps/mobile/locales/*.json` |
| Supabase local | `packages/db/supabase/config.toml`: `project_id` y el esquema del móvil en `additional_redirect_urls` |
| Colores y tipografías | `packages/tokens/src/index.ts` (y las fuentes en `apps/web/src/app/globals.css`) |
| Prefijo de paquetes (opcional) | Reemplazar `@app/` en todos los `package.json` e imports |

## 3. Completar las directrices

En `docs/DIRECTRICES.md`, las secciones **[COMPLETAR]**: visión, fases y decisiones pendientes. En
`docs/ESTADO.md`, la fase 1. Registrar las primeras decisiones en `docs/adr/0003-...`.

## 4. Países, monedas e idiomas

- ¿Solo Chile? No hay que hacer nada.
- Otro país: `packages/core/src/countries.ts` + migración que inserta en `countries`.
- Otro idioma: `packages/i18n/src/messages/<código>.ts` + `MESSAGES` + migración en `locales` + plurales en
  `apps/mobile/src/polyfills.ts`.
- Deshabilitar monedas que no se usarán: no hace falta; solo se ofrecen las del país.

## 5. Servicios externos

1. **Supabase:** crear el proyecto (región São Paulo), aplicar las migraciones (`npx supabase db push`),
   configurar *Site URL* y *Redirect URLs* (web y esquema del móvil), activar 2FA en la cuenta.
2. **Vercel:** importar el repo con *Root Directory* `apps/web`; variables de `apps/web/.env.example`.
3. **Expo:** `npx eas-cli init` en `apps/mobile` (crea el `projectId`), `EXPO_PUBLIC_*` en `eas.json` o EAS
   Environment Variables.
4. **Apple Developer y Google Play:** cuando se acerque la fase de tiendas.
5. **Resend:** clave y dominio con SPF, DKIM y DMARC antes de los primeros clientes.

## 6. Primer trabajo con Claude Code

Pedirle que lea las directrices y proponga el plan de la fase 1 (entidades propias, roles, migraciones con
RLS y tests, servicios, rutas de la API, pantallas web y móvil).
