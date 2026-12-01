# Directrices técnicas — Base Multiempresa

> **Versión:** 1.0 · **Fecha:** 2026-12-01 · **Autor:** Cristóbal Alarcón
> **Origen:** reglas técnicas de Pidora (directrices v1.2 y ADR 0001–0019), generalizadas para cualquier app
> multiempresa con web, Android e iOS desde el primer día.
>
> Este documento es la **fuente de verdad** de cada app que nace de esta base. Claude Code debe leerlo antes de
> cada tarea y respetarlo. Si una petición lo contradice, **se señala la contradicción antes de escribir código**.
> Las decisiones nuevas se registran aquí o en un ADR (`docs/adr/`) en el mismo cambio.
>
> **Al iniciar una app nueva:** seguir `docs/NUEVA-APP.md`, completar las secciones marcadas **[COMPLETAR]**
> y anotar en la cabecera la versión y la fecha.

---

## 1. Visión del producto [COMPLETAR]

- **Qué resuelve y para quién:** …
- **Quién paga:** las empresas (suscripción), los usuarios finales, ambos o nadie (uso interno).
- **Países e idiomas del lanzamiento:** por defecto Chile, `CLP`, `es-CL`. La app nace preparada para más
  países, monedas e idiomas (sección 8), pero solo se **habilitan** los que se vayan a atender.
- **Pilotos:** empresas reales con que se validará cada fase.

---

## 2. Principios no negociables

1. **Multiempresa segura.** Cada empresa ve solo sus datos. El aislamiento se aplica en la base de datos
   (Row Level Security), no solo en la interfaz.
2. **Identidad global, roles por contexto.** Una persona tiene una sola cuenta y puede ser miembro de varias
   empresas con roles distintos.
3. **Una lógica, tres apps.** Web, Android e iOS usan exactamente la misma lógica de negocio. Ninguna regla
   existe solo en una de ellas (sección 4).
4. **Toda la lógica de negocio vive en el servidor.** Precios, permisos, cálculos y validaciones se resuelven en
   el servidor o en la base. Las apps solo muestran y envían datos.
5. **Configuración, no código especial.** Las diferencias entre empresas se expresan con datos y opciones,
   nunca con tablas, pantallas o `if` por tipo de cliente o rubro.
6. **Nada escrito a mano en la configuración.** Lo que el usuario configura sale de listas relacionadas
   (catálogos de la empresa o de la plataforma), no de texto libre que después no se puede validar.
7. **Todo tiempo que afecte a usuarios es configurable por empresa** (plazos, recordatorios, vencimientos).
   Nada de plazos fijos en el código.
8. **Internacional desde el inicio.** Ningún texto, moneda, formato de fecha o zona horaria se escribe fijo
   en el código (sección 8).
9. **Trazabilidad.** Las acciones relevantes quedan en el registro de auditoría con valores antes y después.
10. **Portabilidad.** La app puede migrar a otra nube (Azure, Google Cloud, AWS) sin reescribirse: cada
    proveedor queda detrás de una capa propia (sección 4.3).
11. **Construir por fases.** No implementar funciones de fases futuras; sí dejar el modelo preparado cuando
    estas directrices lo pidan.

---

## 3. Stack técnico

| Capa | Tecnología |
|---|---|
| Lenguaje | **TypeScript** en modo `strict` en todo el repositorio |
| Web (panel, página pública, API) | **Next.js** (App Router) desplegado en **Vercel** |
| Android e iOS | **Expo** (React Native) con **Expo Router**, compilado y publicado con **EAS** |
| Base de datos, auth, archivos, tareas | **Supabase**: PostgreSQL, Auth, RLS, Storage, Edge Functions, Cron |
| Validación y contratos | **Zod** (los mismos esquemas en servidor, web y móvil) |
| Idiomas | `@app/i18n`: catálogos tipados con formato ICU (`intl-messageformat`) |
| Estilos web | Tailwind CSS (+ componentes estilo shadcn/ui) |
| Estilos móvil | Componentes propios de React Native con los mismos tokens de diseño |
| Emails | **Resend** al partir, **Amazon SES** al escalar; siempre detrás de una interfaz propia |
| Notificaciones push | Expo Notifications (FCM en Android, APNs en iOS) detrás de una interfaz propia |
| Tests | **Vitest** (lógica y base de datos) + **Playwright** (flujos web) |
| Gestor de paquetes | **pnpm** con *workspaces* (monorepo) |
| CI | GitHub Actions |
| Diseño | Stitch (pantallas) + skill `anthropic-skills:frontend-design` |

No se agregan otros lenguajes de backend (ej. Python) salvo un servicio aparte muy específico, justificado
en un ADR.

**Versiones:** se fijan en los `package.json`. Node 22 LTS. La app móvil usa las versiones que pide su SDK de
Expo (`npx expo install --check`); la web puede ir en otra versión menor de React. Subir de SDK de Expo es
una tarea propia, con su ADR si cambia algo de arquitectura.

---

## 4. Arquitectura

### 4.1 Estructura del monorepo

```
apps/web               Next.js: páginas, Server Actions delgadas, servicios y API v1 (/api/v1/*)
apps/mobile            Expo: pantallas Android e iOS; usa la API v1 y Supabase con RLS
packages/core          Lógica de dominio pura: dinero, permisos, contratos Zod, fechas, errores
packages/i18n          Textos de todos los idiomas, traductor y elección de idioma
packages/db            Migraciones SQL, tests de RLS, clientes de Supabase, repositorios, tipos generados
packages/auth          Módulo propio de autenticación (envuelve Supabase Auth)
packages/api-client    Cliente tipado de la API v1 (lo usa el móvil)
packages/tokens        Colores, tipografías, espaciados: una sola fuente para web y móvil
packages/ui            Componentes web (sin lógica de negocio)
packages/ui-native     Componentes móviles (sin lógica de negocio)
packages/notifications Envío de emails (y push) detrás de interfaces propias
docs                   Directrices, estado, ADR
```

Dependencias permitidas (de arriba hacia abajo, nunca al revés):

```
apps/web, apps/mobile
   ↓
api-client · auth · notifications · ui · ui-native
   ↓
db · i18n · tokens
   ↓
core   (no depende de nadie más que Zod)
```

`core` e `i18n` no importan nada de Supabase, React ni Next.js: corren igual en el servidor, el navegador y
el teléfono.

### 4.2 Una lógica, tres apps

Una app Expo **no puede llamar a Server Actions de Next.js**. Para que web, Android e iOS hagan lo mismo,
toda operación de negocio tiene una sola puerta:

```
          Web (Next.js)                         Android / iOS (Expo)
   Server Component / Server Action          pantalla → @app/api-client
                │                                        │ HTTPS + Bearer token
                │                                        ▼
                │                         apps/web/src/app/api/v1/* (route handlers)
                └──────────────┬─────────────────────────┘
                               ▼
                  apps/web/src/lib/services/*   ← ÚNICA puerta a cada operación
                  (valida con Zod de @app/core, aplica reglas de @app/core)
                               ▼
                  @app/db repositorios → Supabase (PostgREST / RPC) con RLS
```

Reglas:

1. **Servicios.** Cada operación de negocio es una función en `apps/web/src/lib/services/`. La llaman la
   ruta de la API v1 **y** la Server Action. Nunca hay lógica que exista solo en una Server Action.
2. **API v1.** `apps/web/src/app/api/v1/*` expone los servicios por HTTP, con la envoltura `apiRoute()`:
   acepta la sesión de la web (cookies) o `Authorization: Bearer <token de Supabase>` (móvil), y responde
   los errores como `{ "error": { "key": "errors.…" } }`.
3. **Contratos.** La entrada y la salida de cada ruta tienen un esquema Zod en `@app/core/contracts`.
   `@app/api-client` valida las respuestas con esos mismos esquemas.
4. **Lecturas directas.** El móvil (y la web) pueden **leer** directo de Supabase cuando es una consulta
   simple protegida por RLS (listas, detalle). Toda **escritura con reglas** pasa por la API v1 o por una
   función RPC de la base.
5. **Funciones RPC.** Las operaciones que deben ser atómicas (crear una empresa con su dueño, una reserva con
   varias líneas) se escriben como funciones SQL `security definer` que validan permisos adentro. El servicio
   las llama; las apps no las llaman directo salvo que el ADR de esa función lo permita.
6. **Server Actions delgadas.** Solo leen el formulario, llaman al servicio y devuelven `{ errorKey }`.
7. **Sin estado de negocio en el dispositivo.** El móvil guarda solo la sesión (cifrada) y cachés de
   lectura; nada que el servidor no pueda reconstruir.

### 4.3 Portabilidad: capas propias

| Proveedor | Capa propia | Lo único que cambia al migrar |
|---|---|---|
| Supabase (datos) | `@app/db`: clientes y repositorios. UI y `core` nunca importan `supabase-js` | Los repositorios |
| Supabase Auth | `@app/auth` + función SQL `app.current_user_id()` (las políticas nunca usan `auth.uid()` directo) | Ese módulo y esa función |
| Supabase Storage | Interfaz compatible con S3 (subir, descargar, borrar, URL firmada) | La implementación |
| Vercel | Next.js estándar, sin KV/Blob/Edge Config de Vercel. `NEXT_OUTPUT=standalone` para Docker | Nada de código |
| Resend / SES | `EmailSender` de `@app/notifications` | La clase del proveedor |
| Push (Expo) | Interfaz `PushSender` (cuando se necesite) | La clase del proveedor |
| Pagos, WhatsApp, SMS | Siempre detrás de una interfaz propia, con su ADR | La clase del proveedor |

- **Base de datos:** PostgreSQL estándar; esquema, funciones y políticas en migraciones SQL versionadas.
- **Tareas en segundo plano:** la lógica vive en TypeScript portable (`core` + servicios); Supabase Cron o
  una Edge Function solo la **invocan** (llamando a una ruta protegida con un secreto). Las tareas largas no
  corren en funciones de Vercel.
- **Región:** la más cercana a los usuarios (São Paulo para Chile).
- **Respaldos propios:** además de los de Supabase, un `pg_dump` periódico fuera de Supabase, con una prueba
  de restauración documentada.

### 4.4 Versiones de la API y de la app móvil

- La API es **v1** mientras no se rompa compatibilidad. Un cambio que rompe crea `/api/v2/...` para esa ruta y
  la v1 se mantiene hasta que la versión mínima soportada del móvil ya no la use.
- La app móvil instalada puede tener semanas de antigüedad: **nunca** quitar o renombrar un campo de la API ni
  una columna que el móvil lea directo sin pasar por una versión nueva.
- La plataforma guarda una **versión mínima soportada** del móvil; si la instalada es menor, la app pide
  actualizar (se implementa cuando exista la primera versión en tiendas).
- Actualizaciones OTA (EAS Update) solo para cambios de JavaScript compatibles con el mismo `runtimeVersion`.
  Cambios nativos (permisos, librerías nativas, SDK) requieren una compilación nueva en las tiendas.

---

## 5. Identidad, empresas y roles

### 5.1 Jerarquía

```
USUARIO (cuenta global, perfil con idioma preferido)
 └── es miembro de EMPRESAS con un rol en cada una

ORGANIZACIÓN (agrupa las empresas de un mismo dueño)
 └── EMPRESA (el "tenant": país, moneda, idioma, zona horaria, sus datos)
       └── SUCURSALES (locales o bases de operación; opcionales en la interfaz)
```

| Concepto | Nombre en código | Descripción |
|---|---|---|
| Usuario | `profiles` (+ `auth.users`) | Cuenta global de una persona |
| Organización | `organizations` | Grupo de empresas de un mismo dueño (panel consolidado) |
| Empresa | `companies` | Cliente independiente: sus datos, su configuración, su plan |
| Sucursal | `branches` | Local físico o base de operación de una empresa |
| Membresía | `memberships` | Rol de un usuario en una empresa |
| Administrador de la plataforma | `platform_admins` | Quien opera la plataforma (consola `/admin`) |
| Auditoría | `audit_log` | Quién cambió qué, cuándo, con valores antes y después |

Cada app agrega sus entidades colgando de `companies` (con `company_id`), nunca tablas globales con datos de
negocio.

### 5.2 Roles dentro de una empresa

| Rol | Alcance base |
|---|---|
| `owner` | Todo, incluida la facturación. Solo un dueño crea otros dueños. Una empresa nunca queda sin dueño |
| `admin` | Todo salvo la facturación de la suscripción |
| `member` | Operar según los permisos que la app le dé |
| `viewer` | Solo lectura |

Los permisos se definen como **acciones** en `@app/core/roles.ts` (matriz rol → acciones) y se replican en
las políticas RLS. Cada app agrega sus acciones y roles con una migración y su test. Si se necesitan
alcances por sucursal, se agrega `membership_branches` (sin filas = sin restricción), como en Pidora.

### 5.3 Consola de la plataforma (`/admin`)

- Los clientes de la plataforma son las **empresas** (sus dueños), no los usuarios finales.
- Roles de plataforma: `owner`, `admin`, `support`.
- Soporte entra a la configuración de una empresa **solo con acceso aprobado por la empresa** y por un tiempo
  limitado; nunca ve datos de los clientes finales de la empresa.
- Se construye en la fase en que haga falta (no es parte de la base).

### 5.4 Inicio de sesión

- Email + contraseña con recuperación por email (Supabase Auth). Proveedores sociales (Google, Apple) se
  agregan con un ADR; **si el móvil ofrece inicio con Google u otro proveedor, Apple exige ofrecer también
  "Iniciar sesión con Apple"** en iOS.
- Web: sesión en cookies (`@supabase/ssr`). Móvil: sesión cifrada en el dispositivo (`expo-secure-store`).
- Nunca vincular datos de un invitado a una cuenta sin verificar el email o teléfono.
- **Eliminar la cuenta desde la app** es obligatorio en App Store y Google Play: se implementa antes de la
  primera publicación en tiendas.

---

## 6. Modelo de datos base

La migración `20261201000000_base_multiempresa.sql` crea:

| Tabla | Para qué |
|---|---|
| `locales`, `currencies`, `countries` | Catálogos de la plataforma: qué idiomas, monedas y países están habilitados |
| `profiles` | Datos de la persona: nombre, email, idioma preferido |
| `organizations` | Grupo de empresas de un dueño |
| `companies` | Empresa: `country_code`, `currency`, `default_locale`, `timezone`, `slug` |
| `memberships` | Rol de cada usuario en cada empresa |
| `branches` | Sucursales (zona horaria propia opcional) |
| `platform_admins` | Operadores de la plataforma |
| `audit_log` | Auditoría genérica (`app.audit_row()`) |

Y la función `app_create_company(...)`: alta atómica de organización + empresa + dueño + sucursal, con los
valores por defecto del país.

**Convenciones de tablas:**

- Clave `id uuid default gen_random_uuid()`; `created_at` y, si se edita, `updated_at` con
  `app.touch_updated_at()`.
- Toda tabla de negocio tiene `company_id` (o cuelga de una que lo tenga) y un índice por esa columna.
- Las restricciones de negocio críticas van en la base: `check`, `unique`, claves foráneas y, para choques de
  horario, `exclude using gist` sobre rangos `tstzrange`.
- Las tablas importantes llevan el trigger de auditoría.
- Los nombres de tablas y columnas, en inglés y plural (`companies`, `branches`).

---

## 7. Seguridad y RLS

1. **Ninguna tabla sin RLS**, aunque sea temporal o "de prueba". Un test verifica que ninguna tabla de
   `public` quede sin RLS.
2. **Permisos explícitos.** La migración base revoca los permisos que Supabase da por defecto a `anon` y
   `authenticated`; cada tabla concede solo lo que necesita (`grant select`, `grant update (columna, ...)`).
   Las columnas delicadas (ej. `companies.currency`) no se conceden para `update`: se cambian con un proceso
   propio.
3. **Funciones de permisos en el esquema `app`** (no expuesto por la API): `app.current_user_id()`,
   `app.is_company_member()`, `app.has_company_role()`, `app.can_manage_company()`. Son `security definer`
   con `set search_path = ''`.
4. **Toda tabla nueva con datos de negocio lleva sus políticas y su test** en `packages/db/test/`:
   aislamiento entre empresas, permisos por rol, anónimos sin acceso.
5. **Clave secreta de Supabase solo en el servidor** (Vercel, Edge Functions). Nunca en el navegador, la app
   móvil ni el repositorio. Todo lo que va en el móvil (`EXPO_PUBLIC_*`) es público: cualquiera puede
   extraerlo del instalable.
6. **Todo `update` lleva `where`** en las funciones SQL: Supabase rechaza los que no tienen (pg-safeupdate)
   y los tests locales no lo detectan.
7. **Buckets privados por defecto**; archivos con URL firmadas, salvo contenido público explícito.
8. **Security Advisor** de Supabase revisado después de cada migración y antes de cada publicación.
9. **Verificación en dos pasos** en las cuentas de GitHub, Vercel, Supabase, Expo, Apple y Google.
10. **Datos personales:** el mínimo necesario. Revisar la ley de protección de datos de cada país habilitado
    (Chile: Ley 19.628 y su reforma, Ley 21.719) antes de guardar datos sensibles; los datos de salud u otros
    sensibles requieren un ADR y asesoría legal.
11. **Auditoría:** nadie escribe ni borra `audit_log` desde la app; dueño y admin la leen.
12. **Secretos solo en variables de entorno** (Vercel, Supabase, EAS Secrets); nunca en el repositorio.

---

## 8. Idiomas, monedas, países y zonas horarias

Objetivo: vender en otro país o idioma debe ser **agregar datos**, no reescribir pantallas.

### 8.1 Idiomas (multiidioma)

- **Ningún texto de interfaz escrito en el código.** Todo texto visible sale de `@app/i18n`
  (`t('companies.title')`). Vale para la web, el móvil, los emails y los PDF.
- Idioma base: `es-CL` (`packages/i18n/src/messages/es-CL.ts`). Los demás idiomas tienen exactamente las
  mismas claves; lo exige el tipo `Messages` y lo revisa un test (mismas claves, ICU válido, mismas variables).
- Formato **ICU** para variables y plurales: `'{count, plural, one {1 empresa} other {# empresas}}'`. Nunca
  armar frases concatenando textos.
- **Elección del idioma** (`resolveLocale`), en este orden: preferencia del usuario (`profiles.locale`) →
  idioma de la empresa (`companies.default_locale`, para emails y documentos a terceros) → idioma del
  navegador o del teléfono → `es-CL`.
- **Errores con clave, no con texto.** El servidor, la API y las funciones SQL devuelven claves
  (`errors.company.lastOwner`); cada cliente las traduce. Las funciones SQL lanzan
  `raise exception 'errors.…'`.
- **Textos de la plataforma guardados en la base** (nombres de planes, catálogos precargados): `jsonb` por
  idioma, `{"es-CL": "…", "en-US": "…"}`, leído con `localized()`.
- **Textos que escribe la empresa** (nombre de un producto, una descripción) se guardan tal cual, en el
  idioma de la empresa. Traducirlos es una función aparte, si se necesita.
- Nombres de países, idiomas y monedas: con `Intl.DisplayNames`, no en los catálogos de textos.
- Agregar un idioma: crear `messages/<código>.ts`, sumarlo a `MESSAGES`, insertarlo en `locales` con una
  migración, agregar sus plurales a `apps/mobile/src/polyfills.ts` y los textos de la tienda
  (`apps/mobile/locales/`).
- Diseño: las pantallas soportan textos un 30–40 % más largos que en español. Si se habilita un idioma de
  derecha a izquierda, se revisa con un ADR.

### 8.2 Monedas (multimoneda)

- Cada empresa tiene su moneda (`companies.currency`, ISO 4217). Todos sus montos se guardan como **enteros
  en la unidad mínima** de esa moneda (`bigint`): pesos para CLP, centavos para USD. **Nunca `float`.**
- La moneda define los decimales; el idioma de quien mira define los separadores: `formatMoney(amount,
  currency, locale)` y `parseMoney(texto, currency, locale)` de `@app/core`. **Nunca formatear montos a mano.**
- Porcentajes en puntos básicos enteros (`1250` = 12,5 %) con `percentOf()`.
- Sumar montos de monedas distintas es un error (`sumMoney`). Si una app necesita convertir, crea una tabla
  de tipos de cambio con fecha y guarda en cada operación el tipo usado (ADR propio).
- Si una tabla puede tener montos en una moneda distinta a la de la empresa (ej. la suscripción de la
  plataforma cobrada en USD), lleva su propia columna `currency`.
- Cambiar la moneda de una empresa con datos es un proceso propio (no un simple `update`), porque afecta a
  todos los montos guardados.
- Agregar una moneda: `CURRENCIES` en `@app/core/money.ts` + fila en `currencies` (un test exige que
  coincidan).

### 8.3 Países

- `countries` guarda, por país: moneda, idioma y zona horaria por defecto. Al crear una empresa se proponen
  esos valores; la empresa puede cambiarlos.
- Lo que cambia por país (impuestos, documentos tributarios, feriados, formatos de identificación) va en
  tablas por país con su ADR, nunca en `if (país === 'CL')`.
- Habilitar un país: `COUNTRIES` en `@app/core/countries.ts` + fila en `countries` (un test exige que
  coincidan).

### 8.4 Fechas y zonas horarias

- Se guardan en UTC (`timestamptz`) y se muestran en la zona horaria de la empresa (o de la sucursal, si
  tiene una) con el idioma de quien mira: `formatDateTime(fecha, zona, idioma)`.
- Los tests de cualquier cálculo con horas cubren el cambio de horario de verano (Chile: `America/Santiago`).
- Las fechas sin hora (cumpleaños, vencimientos) se guardan como `date`, no como `timestamptz`.

---

## 9. Configuración por empresa

- Todo lo que pueda variar entre empresas es una **opción de la empresa** (o de su sucursal o de cada
  elemento), con un valor por defecto razonable.
- **Plantillas:** si la app atiende rubros distintos, cada rubro es una plantilla que **precarga** opciones y
  catálogos; nunca cambia cómo funciona la app. Una empresa puede aplicar una plantilla después de creada.
- **Catálogos en vez de texto libre:** categorías, habilidades, tipos, motivos… son listas de la empresa
  que se eligen; no se escribe texto libre que después haya que interpretar.
- **Campos definidos por la empresa:** si hace falta, un único catálogo de tipos de campo (texto, entero,
  decimal, fecha, sí/no, opción) con su validación en `core` y en la base (patrón de Pidora, ADR 0014).

---

## 10. Interfaz y diseño

- **Tokens de diseño** en `@app/tokens` (colores claro y oscuro, tipografías, espaciados, radios). La web los
  convierte en variables CSS para Tailwind; el móvil los usa directo. Nunca colores ni tamaños sueltos.
- Componentes **sin lógica de negocio**: reciben datos y avisan acciones.
- La web y el móvil **comparten lógica, contratos, textos y tokens, no componentes**. Cada plataforma usa
  sus componentes nativos (`@app/ui` y `@app/ui-native`) para verse y comportarse como se espera.
- Diseño de pantallas con el skill `anthropic-skills:frontend-design`; las pantallas oficiales vienen de
  Stitch (ver la forma de trabajo de Pidora, ADR 0016) y se registran en `docs/diseno/`.
- Web siempre adaptable al celular y usable como PWA.
- Accesibilidad: contraste AA, textos escalables, áreas táctiles de 44×44 px, etiquetas en todo control.
- Modo oscuro desde el inicio (los tokens ya lo traen).

---

## 11. App móvil

- **Expo Router**, nueva arquitectura de React Native, motor Hermes. Los polyfills de `Intl` que falten van
  en `apps/mobile/src/polyfills.ts`.
- Configuración pública por variables `EXPO_PUBLIC_*` (`.env`, `eas.json`); nada secreto.
- **Sesión:** `createDeviceDbClient` con almacenamiento cifrado (`secure-storage.ts`).
- **Operaciones:** con `@app/api-client` contra la API v1; lecturas simples directo con RLS (sección 4.2).
- **Compilación y publicación:** EAS Build (perfiles `development`, `preview`, `production`) y EAS Submit.
  Los identificadores (`ios.bundleIdentifier`, `android.package`) se fijan antes de la primera compilación y
  **no cambian nunca**.
- **Actualizaciones OTA** con EAS Update por canal (`preview`, `production`); `runtimeVersion` por versión de
  la app.
- **Enlaces profundos:** esquema propio (`app.json → scheme`) y, para producción, Universal Links (iOS) y App
  Links (Android) con el dominio de la web. Las URL de redirección de Supabase Auth incluyen el esquema.
- **Push:** se registra el token del dispositivo por usuario en una tabla con RLS cuando se implemente; los
  envíos salen del servidor, detrás de `PushSender`.
- **Tiendas:** cuenta de Apple Developer y Google Play a nombre de la empresa dueña de la app; política de
  privacidad publicada; formulario de datos (App Privacy / Data safety) al día; eliminación de cuenta desde la
  app.
- Prioridad del móvil: lo que se usa en terreno o todos los días. Lo administrativo puede quedar solo en la web.

---

## 12. Notificaciones

- Emails con `EmailSender` (`@app/notifications`): Resend al partir, SES al escalar. Sin claves, en
  desarrollo se muestran en la consola.
- Todo email sale en el idioma del destinatario (su preferencia o el de la empresa) y con la marca de la
  empresa cuando corresponde.
- Dominio de envío con SPF, DKIM y DMARC antes de usar la app con clientes reales.
- Canales con costo por mensaje (WhatsApp, SMS) nunca ilimitados: cuota por empresa y registro de consumo.
- Registrar cada envío (canal, tipo, estado) cuando la app dependa de que lleguen.

---

## 13. Planes y derechos (si la app se vende por suscripción)

- Tabla de planes y de **derechos por empresa** (función habilitada + límites), copiados del plan al
  contratarlo para poder agregar extras sin tocar el plan.
- Los límites se validan en el servidor (mensaje claro, `core`) **y** en la base (trigger), como garantía.
- Crear o cambiar planes no requiere cambios de código. Precios en enteros de la moneda del plan.
- Patrón probado en Pidora: ADR 0009 a 0013 (planes con versiones, impuestos por país, cobros mensuales).

---

## 14. Pruebas y CI

| Comando | Qué prueba | Obligatorio |
|---|---|---|
| `pnpm typecheck` | Tipos de todos los paquetes y apps | Siempre |
| `pnpm test` | Lógica (`core`), textos (`i18n`), cliente de la API, emails | Siempre |
| `pnpm test:db` | Migraciones en un PostgreSQL limpio, RLS, roles, auditoría, catálogos | Siempre |
| `pnpm --filter @app/web e2e` | Flujos críticos de la web con Playwright | Si cambia la interfaz web |
| `pnpm --filter @app/mobile export:check` | Que el móvil se empaquete para Android e iOS | Si cambia el móvil o un paquete que usa |

- Toda función de precio, permiso, disponibilidad o cálculo de dinero lleva tests.
- Toda tabla de negocio lleva su test de RLS.
- GitHub Actions corre todo en cada PR (`.github/workflows/ci.yml`).
- Nada se publica con tests en rojo; nunca se desactiva un test para pasar.

---

## 15. Entornos y despliegue

| Entorno | Web | Base | Móvil |
|---|---|---|---|
| Local | `pnpm dev` | Supabase local (`npx supabase start --workdir packages/db`) | Expo Go / development build |
| Preview | Vercel Preview por PR | Proyecto Supabase de pruebas (o ramas de Supabase) | EAS `preview` (distribución interna) |
| Producción | Vercel Production (`main`) | Proyecto Supabase Pro | EAS `production` → tiendas |

- **Migraciones** solo con archivos en `packages/db/supabase/migrations/`; se aplican a producción antes de
  fusionar el código que las usa, y deben ser compatibles con la versión anterior de la app (el móvil
  instalado sigue usándola).
- Tras cada migración: regenerar `packages/db/src/database.types.ts` (`pnpm --filter @app/db types`) y
  revisar el Security Advisor.
- Vercel: *Root Directory* `apps/web`. La URL y la clave pública de Supabase pueden ir en
  `apps/web/.env.production` (no son secretas); los secretos en *Environment Variables*.
- Supabase Auth: *Site URL* y *Redirect URLs* con el dominio de la web y el esquema de la app móvil.

---

## 16. Convenciones de código

- TypeScript `strict` con `noUncheckedIndexedAccess`; sin `any` salvo justificación comentada.
- **Código en inglés; interfaz en el idioma del usuario** mediante `@app/i18n`. Comentarios y documentación
  del proyecto en español.
- Validación con Zod en toda entrada (API, Server Actions, formularios); los esquemas no llevan mensajes de
  texto: `fieldErrors()` los convierte en claves.
- Lógica de dominio en `core` como funciones puras con tests.
- Fechas en UTC; montos en enteros de la unidad mínima; textos por clave.
- Componentes de UI sin lógica de negocio.
- Commits pequeños y descriptivos, en español.
- Nombres de paquetes `@app/*` (se pueden renombrar al iniciar la app, ver `docs/NUEVA-APP.md`).

---

## 17. Infraestructura y costos (referencia, diciembre 2026; revisar antes de fijar precios)

**Desarrollo:** Vercel Hobby + Supabase Free + Resend Free + Expo (plan gratuito), sin costo. Vercel Hobby es
solo uso personal no comercial y Supabase Free pausa proyectos inactivos y no tiene respaldos diarios:
**no se usan con clientes reales**.

**Producción (desde el primer cliente real):**

| Servicio | Plan | Costo aprox. |
|---|---|---|
| Vercel | Pro | US$20/mes + uso |
| Supabase | Pro | US$25/mes + uso (respaldos diarios) |
| Resend | Pro | US$20/mes (50.000 emails) |
| Apple Developer Program | — | US$99/año |
| Google Play Console | — | US$25, pago único |
| Expo (EAS) | Gratuito al partir; plan pagado si faltan compilaciones o actualizaciones | Revisar precios vigentes |

Los canales con costo por mensaje (WhatsApp, SMS) suelen ser el mayor costo variable: se calculan antes de
incluirlos en un plan.

---

## 18. Fases tipo

| Fase | Contenido | Criterio de término |
|---|---|---|
| **0. Base** | Este repositorio: monorepo, multiempresa, RLS, i18n, multimoneda, web + móvil + API v1, CI | Tests en verde; web y móvil inician sesión y listan empresas |
| **1. Fundaciones de la app** [COMPLETAR] | Entidades propias de la app, roles y permisos, plantillas | Una empresa configura lo básico; RLS probado |
| **2. MVP** [COMPLETAR] | El flujo principal de punta a punta en web y móvil | Una empresa real lo usa una semana |
| **3. Tiendas** | Iconos, splash, política de privacidad, eliminación de cuenta, enlaces universales, push | App publicada en App Store y Google Play |
| **4+.** [COMPLETAR] | … | … |

---

## 19. Decisiones pendientes [COMPLETAR]

- Nombre de la app, dominio y marca (registro en NIC Chile e INAPI si aplica).
- Identificadores de la app móvil (`com.empresa.app`).
- Países, monedas e idiomas del lanzamiento.
- Precios de planes (si aplica).
- Proveedor de pagos (si aplica).

---

## 20. Reglas de trabajo para Claude Code

1. Leer este documento al inicio de cada tarea y `docs/ESTADO.md` al empezar una sesión.
2. Antes de implementar algo no trivial, **presentar un plan breve** (archivos, tablas, migraciones, rutas de
   la API) y esperar aprobación.
3. Trabajar solo en la fase actual. Si algo pertenece a una fase futura, decirlo y no implementarlo.
4. Si una petición contradice este documento, señalarlo antes de escribir código.
5. Toda operación de negocio pasa por un servicio usado por la web y por la API v1; nada de lógica solo en
   una Server Action o solo en el móvil.
6. Nunca poner lógica de negocio en componentes de UI.
7. Toda tabla nueva con datos de negocio lleva RLS, permisos explícitos y su test.
8. Toda función de dinero, precio, permiso o disponibilidad lleva tests.
9. Ningún texto visible escrito en el código: siempre `@app/i18n`, en todos los idiomas habilitados.
10. Ningún monto formateado a mano ni guardado con decimales.
11. Cambios de base de datos solo con migraciones versionadas; todo `update` con `where`.
12. Explicar los cambios en lenguaje simple, en español: el dueño programa con apoyo de Claude y necesita
    entender qué se hizo y por qué.
13. Al tomar una decisión nueva de arquitectura, actualizar este documento o agregar un ADR en el mismo cambio.
14. Mantener `docs/ESTADO.md` al día al terminar cada tarea.
