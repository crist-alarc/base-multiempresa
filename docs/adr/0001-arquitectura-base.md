# ADR 0001 — Arquitectura base: multiempresa en web, Android e iOS

- **Fecha:** 2026-12-01
- **Estado:** aceptada
- **Contexto:** se crea un repositorio base a partir de lo aprendido en Pidora, para iniciar apps nuevas con
  el mismo stack (TypeScript, Supabase, Vercel) y con web, Android e iOS desde el primer día. Decisiones del
  dueño: repositorio `base-multiempresa`, directrices + esqueleto que compila, Next.js para la web y Expo para
  el móvil, Chile por defecto pero multimoneda y multiidioma.

## 1. Next.js para la web y Expo para el móvil (sin compartir componentes)

Se comparten la lógica (`core`), los contratos (Zod), los textos (`i18n`), los tokens de diseño y el acceso
a datos. No se comparten componentes visuales.

**Alternativa descartada:** una sola base de pantallas con Expo también para la web (React Native Web).
Ahorra pantallas, pero la web queda menos indexable, con menos ecosistema (shadcn/ui, Tailwind) y sin el
modelo de servidor de Next.js que ya funciona en Pidora.

## 2. Una sola puerta por operación: servicios + API v1

Pidora resolvía casi todo con Server Actions, que una app Expo no puede llamar. En la base, cada operación de
negocio es un **servicio** (`apps/web/src/lib/services/`) que llaman la Server Action (web) y la ruta
`/api/v1/*` (móvil). La API acepta cookies o `Authorization: Bearer`; con ambos el cliente de Supabase usa la
clave pública y RLS.

**Alternativas descartadas:**
- *Solo RPC de Postgres para todo:* obligaría a escribir en SQL lógica que hoy es TypeScript probado en `core`.
  Se usan RPC solo para operaciones atómicas.
- *Edge Functions de Supabase como API:* reparte la lógica en dos lugares y otro entorno (Deno).
- *Un backend aparte (ej. NestJS):* un servicio más que desplegar, sin ganancia para el tamaño esperado.

## 3. La API vive dentro de la app web

Mientras el volumen lo permita, la API v1 se despliega con la web en Vercel (una sola app, un solo
despliegue). Si en el futuro hace falta separarla, los servicios ya están aislados y se mueven sin cambiar los
clientes (la URL base es configurable en el móvil).

## 4. Errores con clave de traducción

Las funciones SQL, los servicios y la API devuelven claves (`errors.company.lastOwner`), no textos. Así un
mismo error se muestra en el idioma de cada usuario, en web y móvil.

## 5. Permisos explícitos en la base

La migración base revoca los permisos por defecto de Supabase y concede tabla por tabla (incluso columna por
columna en `update`). Lección de Pidora (ADR 0014 de Pidora): un dueño podía editar columnas que no debía.

## 6. Sesión en el móvil cifrada

La sesión se guarda en `expo-secure-store` (Keychain / Keystore), partida en trozos porque ese almacenamiento
admite valores chicos. Se descartó AsyncStorage (sin cifrado).

## 7. Tests sin Docker para la base

Los tests de RLS corren contra un PostgreSQL limpio con un stub mínimo de Supabase (`test/supabase-stub.sql`),
como en Pidora: son rápidos y corren en CI sin levantar Supabase completo.
