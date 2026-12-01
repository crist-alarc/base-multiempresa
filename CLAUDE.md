# Instrucciones para Claude Code

**Lee `docs/DIRECTRICES.md` antes de cada tarea y `docs/ESTADO.md` al empezar una sesión.** Las directrices
son la fuente de verdad y prevalecen sobre cualquier otra documentación del repositorio. Resumen de las reglas
de trabajo (sección 20):

- Antes de algo no trivial, presentar un plan breve (archivos, tablas, migraciones, rutas de la API) y esperar
  aprobación.
- Trabajar solo en la fase actual; señalar cualquier contradicción con las directrices antes de escribir código.
- **Una lógica, tres apps:** toda operación de negocio es un servicio (`apps/web/src/lib/services/`) usado por
  la Server Action y por la API v1 (`/api/v1/*`), que es lo que llama el móvil.
- Toda tabla con datos de negocio lleva RLS, permisos explícitos y su test; toda función de dinero, precio,
  permiso o disponibilidad lleva tests.
- **Nada de texto visible en el código:** todo con `@app/i18n`, en todos los idiomas habilitados. Los errores
  viajan como claves `errors.…`.
- **Dinero:** enteros en la unidad mínima de la moneda de la empresa; `formatMoney`/`parseMoney` de `@app/core`.
- Cambios de base de datos solo con migraciones versionadas; todo `update` lleva `where` (pg-safeupdate).
- Explicar los cambios en lenguaje simple, en español.
- Las decisiones nuevas de arquitectura se registran en las directrices o en un ADR en `docs/adr/`.
- Diseño de pantallas con el skill `anthropic-skills:frontend-design`.

Comandos de verificación antes de cada push: `pnpm typecheck`, `pnpm test`, `pnpm test:db` (PostgreSQL
local), y según lo que cambie, `pnpm --filter @app/web e2e` y `pnpm --filter @app/mobile export:check`.
Tras cada migración: regenerar `packages/db/src/database.types.ts` y revisar el Security Advisor.
