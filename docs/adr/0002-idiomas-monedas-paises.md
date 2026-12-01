# ADR 0002 — Idiomas, monedas y países

- **Fecha:** 2026-12-01
- **Estado:** aceptada
- **Contexto:** el dueño pide Chile por defecto, pero que vender en otro país o idioma no sea complejo.
  En Pidora la moneda se agregó en la fase 3 (ADR 0006 de Pidora) y los textos quedaron en español en el
  código; aquí se dejan listos desde el inicio.

## 1. Catálogo de textos propio, tipado, con ICU

`@app/i18n` guarda los textos como objetos TypeScript por idioma. El idioma base (`es-CL`) define las claves;
los demás deben tener las mismas (error de tipos si falta una) y un test revisa que el ICU sea válido y que
las variables coincidan. El traductor usa `intl-messageformat`, que corre igual en Node, el navegador y
Hermes (con polyfills de plurales en el móvil).

**Alternativas descartadas:** `next-intl` (solo web) e `i18next` (sin tipos estrictos por clave y con
configuración distinta en cada plataforma). Si la app crece a muchos idiomas con traductores externos, se
puede pasar a archivos JSON y una plataforma de traducción sin cambiar `t()`.

## 2. Idioma elegido por capas

Preferencia del usuario (`profiles.locale`, la misma en web y móvil) → idioma de la empresa
(`companies.default_locale`, para emails y documentos a terceros) → navegador/teléfono → `es-CL`.
En la web se guarda además en una cookie para las páginas sin sesión.

## 3. Moneda por empresa, montos enteros

`companies.currency` define la moneda; todos los montos son enteros en su unidad mínima. La moneda define los
decimales y el idioma de quien mira, los separadores. La moneda no se puede editar con un `update` simple
(permiso de columna no concedido).

## 4. Catálogos en la base y en el código, comprobados por test

`locales`, `currencies` y `countries` existen en la base (claves foráneas y validación en SQL) y en el código
(`MESSAGES`, `CURRENCIES`, `COUNTRIES`, para funciones puras sin consultar la base). `test/catalogs.test.ts`
falla si no coinciden.

Se habilitan al inicio: idiomas `es-CL` y `en-US`; monedas CLP, USD, EUR, ARS, BRL, COP, MXN y PEN (solo
formato; operar en ellas no exige nada más); país `CL`. Cada app habilita los que vaya a atender.
