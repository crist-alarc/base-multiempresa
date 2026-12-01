-- =============================================================================
-- Base multiempresa (ADR 0001 y 0002)
--
-- Usuarios globales → organizaciones → empresas (tenant) → sucursales, membresías con rol,
-- catálogos de países, monedas e idiomas, auditoría y RLS en todo.
--
-- Reglas que esta migración deja como ejemplo (directrices, sección 7):
--   * Ninguna tabla sin RLS. Los permisos se conceden explícitamente (se revocan los de Supabase).
--   * Las políticas usan app.current_user_id(), nunca auth.uid() directo.
--   * Las funciones de permisos viven en el esquema `app`, que la API no expone.
--   * Los errores se lanzan con una CLAVE de traducción ('errors.…'), nunca con texto en un idioma.
--   * Todo UPDATE lleva WHERE (Supabase usa pg-safeupdate).
-- =============================================================================

create extension if not exists pgcrypto;

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Usuario actual: único punto que conoce el proveedor de autenticación
-- -----------------------------------------------------------------------------
create or replace function app.current_user_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select auth.uid()
$$;

-- -----------------------------------------------------------------------------
-- Catálogos de la plataforma: idiomas, monedas y países
-- (deben coincidir con @app/i18n y @app/core; lo comprueba test/catalogs.test.ts)
-- -----------------------------------------------------------------------------
create table public.locales (
  code text primary key check (code ~ '^[a-z]{2}-[A-Z]{2}$'),
  enabled boolean not null default true
);

create table public.currencies (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  minor_units smallint not null check (minor_units between 0 and 4),
  enabled boolean not null default true
);

create table public.countries (
  code text primary key check (code ~ '^[A-Z]{2}$'),
  default_currency text not null references public.currencies (code),
  default_locale text not null references public.locales (code),
  default_timezone text not null,
  enabled boolean not null default true
);

insert into public.locales (code) values ('es-CL'), ('en-US');
insert into public.currencies (code, minor_units) values
  ('CLP', 0), ('USD', 2), ('EUR', 2), ('ARS', 2), ('BRL', 2), ('COP', 2), ('MXN', 2), ('PEN', 2);
insert into public.countries (code, default_currency, default_locale, default_timezone)
values ('CL', 'CLP', 'es-CL', 'America/Santiago');

-- -----------------------------------------------------------------------------
-- Perfiles (uno por cuenta de Supabase Auth)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  -- Idioma preferido de la persona; null = usar el de la empresa o el del dispositivo
  locale text references public.locales (code),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Organizaciones, empresas, sucursales y membresías
-- -----------------------------------------------------------------------------
create type public.company_role as enum ('owner', 'admin', 'member', 'viewer');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  country_code text not null references public.countries (code),
  -- Moneda de operación: todos los montos de la empresa son enteros en su unidad mínima
  currency text not null references public.currencies (code),
  -- Idioma por defecto de la empresa (emails, documentos, clientes sin preferencia)
  default_locale text not null references public.locales (code),
  timezone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index companies_organization_idx on public.companies (organization_id);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.company_role not null,
  created_at timestamptz not null default now(),
  unique (company_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  -- null = usa la zona horaria de la empresa
  timezone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index branches_company_idx on public.branches (company_id);

-- Personas que operan la plataforma (consola /admin). No ven datos de clientes finales.
create type public.platform_role as enum ('owner', 'admin', 'support');
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.platform_role not null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Auditoría
-- -----------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  company_id uuid,
  table_name text not null,
  record_id uuid,
  action text not null check (action in ('insert', 'update', 'delete')),
  old_values jsonb,
  new_values jsonb,
  actor_id uuid,
  created_at timestamptz not null default now()
);
create index audit_log_company_idx on public.audit_log (company_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Funciones de permisos (esquema app, no expuesto por la API)
-- -----------------------------------------------------------------------------
create or replace function app.has_company_role(p_company_id uuid, p_roles public.company_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.company_id = p_company_id
      and m.user_id = app.current_user_id()
      and m.role = any (p_roles)
  )
$$;

create or replace function app.is_company_member(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.has_company_role(p_company_id, enum_range(null::public.company_role))
$$;

create or replace function app.can_manage_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.has_company_role(p_company_id, array['owner', 'admin']::public.company_role[])
$$;

create or replace function app.is_org_member(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.companies c
    join public.memberships m on m.company_id = c.id
    where c.organization_id = p_organization_id and m.user_id = app.current_user_id()
  )
$$;

create or replace function app.shares_company_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships a
    join public.memberships b on b.company_id = a.company_id
    where a.user_id = app.current_user_id() and b.user_id = p_user_id
  )
$$;

create or replace function app.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.platform_admins where user_id = app.current_user_id())
$$;

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------
create or replace function app.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function app.touch_updated_at();
create trigger companies_touch before update on public.companies
  for each row execute function app.touch_updated_at();
create trigger branches_touch before update on public.branches
  for each row execute function app.touch_updated_at();

-- Perfil automático al registrarse
create or replace function app.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

-- Una empresa nunca queda sin dueño
create or replace function app.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.companies where id = old.company_id)
     and not exists (
       select 1 from public.memberships
       where company_id = old.company_id and role = 'owner' and id <> old.id
     ) then
    raise exception 'errors.company.lastOwner' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end
$$;

create trigger memberships_last_owner before update or delete on public.memberships
  for each row execute function app.protect_last_owner();

-- Auditoría genérica: valores antes y después y quién lo hizo
create or replace function app.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
  v_company uuid;
begin
  v_company := case
    when tg_table_name = 'companies' then (v_row ->> 'id')::uuid
    else (v_row ->> 'company_id')::uuid
  end;
  insert into public.audit_log (company_id, table_name, record_id, action, old_values, new_values, actor_id)
  values (
    v_company,
    tg_table_name,
    (v_row ->> 'id')::uuid,
    lower(tg_op),
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end,
    app.current_user_id()
  );
  return coalesce(new, old);
end
$$;

create trigger companies_audit after insert or update or delete on public.companies
  for each row execute function app.audit_row();
create trigger memberships_audit after insert or update or delete on public.memberships
  for each row execute function app.audit_row();
create trigger branches_audit after insert or update or delete on public.branches
  for each row execute function app.audit_row();

-- -----------------------------------------------------------------------------
-- Utilidades
-- -----------------------------------------------------------------------------
create or replace function app.slugify(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(trim(both '-' from regexp_replace(
      lower(translate(p_text, 'áéíóúüñÁÉÍÓÚÜÑàèìòùçãõâêôÀÈÌÒÙÇÃÕÂÊÔ', 'aeiouunaeiouunaeioucaoaeoaeioucaoaeo')),
      '[^a-z0-9]+', '-', 'g')), ''),
    'empresa'
  )
$$;

create or replace function app.is_valid_timezone(p_timezone text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone)
$$;

-- -----------------------------------------------------------------------------
-- RPC: crear empresa (atómico: organización + empresa + dueño + sucursal principal)
-- -----------------------------------------------------------------------------
create or replace function public.app_create_company(
  p_name text,
  p_country_code text,
  p_currency text default null,
  p_locale text default null,
  p_timezone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := app.current_user_id();
  v_country public.countries;
  v_currency text;
  v_locale text;
  v_timezone text;
  v_org uuid;
  v_company uuid;
  v_base_slug text;
  v_slug text;
  v_n int := 1;
begin
  if v_user is null then
    raise exception 'errors.auth.required' using errcode = 'P0001';
  end if;
  if p_name is null or length(trim(p_name)) not between 2 and 120 then
    raise exception 'errors.validation.invalid' using errcode = 'P0001';
  end if;

  select * into v_country from public.countries where code = p_country_code and enabled;
  if not found then
    raise exception 'errors.company.countryDisabled' using errcode = 'P0001';
  end if;

  v_currency := coalesce(p_currency, v_country.default_currency);
  if not exists (select 1 from public.currencies where code = v_currency and enabled) then
    raise exception 'errors.company.currencyDisabled' using errcode = 'P0001';
  end if;

  v_locale := coalesce(p_locale, v_country.default_locale);
  if not exists (select 1 from public.locales where code = v_locale and enabled) then
    raise exception 'errors.company.localeDisabled' using errcode = 'P0001';
  end if;

  v_timezone := coalesce(p_timezone, v_country.default_timezone);
  if not app.is_valid_timezone(v_timezone) then
    raise exception 'errors.validation.invalid' using errcode = 'P0001';
  end if;

  -- Una organización por dueño (se reutiliza la primera que creó)
  select id into v_org from public.organizations where created_by = v_user order by created_at limit 1;
  if v_org is null then
    insert into public.organizations (name, created_by) values (trim(p_name), v_user) returning id into v_org;
  end if;

  v_base_slug := app.slugify(p_name);
  v_slug := v_base_slug;
  while exists (select 1 from public.companies where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base_slug || '-' || v_n;
  end loop;

  insert into public.companies (organization_id, name, slug, country_code, currency, default_locale, timezone)
  values (v_org, trim(p_name), v_slug, v_country.code, v_currency, v_locale, v_timezone)
  returning id into v_company;

  insert into public.memberships (company_id, user_id, role) values (v_company, v_user, 'owner');
  -- El nombre de la sucursal es dato del usuario, no texto de la interfaz: se puede renombrar
  insert into public.branches (company_id, name) values (v_company, trim(p_name));

  return v_company;
end
$$;

-- -----------------------------------------------------------------------------
-- RLS y permisos explícitos
-- -----------------------------------------------------------------------------
alter table public.locales enable row level security;
alter table public.currencies enable row level security;
alter table public.countries enable row level security;
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.companies enable row level security;
alter table public.memberships enable row level security;
alter table public.branches enable row level security;
alter table public.platform_admins enable row level security;
alter table public.audit_log enable row level security;

-- Se parte de cero: nada es accesible salvo lo que se concede abajo
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon;
-- Las políticas RLS de usuarios con sesión llaman a estas funciones (el esquema app no se expone por la API)
grant execute on all functions in schema app to authenticated, service_role;

-- Catálogos: lectura pública
grant select on public.locales, public.currencies, public.countries to anon, authenticated;
create policy locales_read on public.locales for select to anon, authenticated using (true);
create policy currencies_read on public.currencies for select to anon, authenticated using (true);
create policy countries_read on public.countries for select to anon, authenticated using (true);

-- Perfiles: el propio y los de quienes comparten empresa; cada uno edita solo su nombre e idioma
grant select on public.profiles to authenticated;
grant update (full_name, locale) on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated
  using (id = app.current_user_id() or app.shares_company_with(id));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = app.current_user_id()) with check (id = app.current_user_id());

-- Organizaciones: lectura para miembros de alguna de sus empresas; se crean con la RPC
grant select on public.organizations to authenticated;
create policy organizations_read on public.organizations for select to authenticated
  using (created_by = app.current_user_id() or app.is_org_member(id));

-- Empresas: miembros leen; dueño y admin editan datos generales (la moneda cambia solo con un
-- proceso propio, porque afecta a todos los montos guardados)
grant select on public.companies to authenticated;
grant update (name, default_locale, timezone) on public.companies to authenticated;
create policy companies_read on public.companies for select to authenticated
  using (app.is_company_member(id) or app.is_platform_admin());
create policy companies_update on public.companies for update to authenticated
  using (app.can_manage_company(id)) with check (app.can_manage_company(id));

-- Membresías: los miembros ven al equipo; dueño y admin lo gestionan; solo un dueño crea dueños
grant select, insert, delete on public.memberships to authenticated;
grant update (role) on public.memberships to authenticated;
create policy memberships_read on public.memberships for select to authenticated
  using (app.is_company_member(company_id));
create policy memberships_insert on public.memberships for insert to authenticated
  with check (
    app.can_manage_company(company_id)
    and (role <> 'owner' or app.has_company_role(company_id, array['owner']::public.company_role[]))
  );
create policy memberships_update on public.memberships for update to authenticated
  using (
    app.can_manage_company(company_id)
    and (role <> 'owner' or app.has_company_role(company_id, array['owner']::public.company_role[]))
  )
  with check (
    app.can_manage_company(company_id)
    and (role <> 'owner' or app.has_company_role(company_id, array['owner']::public.company_role[]))
  );
create policy memberships_delete on public.memberships for delete to authenticated
  using (
    app.can_manage_company(company_id)
    and (role <> 'owner' or app.has_company_role(company_id, array['owner']::public.company_role[]))
  );

-- Sucursales
grant select, insert, delete on public.branches to authenticated;
grant update (name, timezone) on public.branches to authenticated;
create policy branches_read on public.branches for select to authenticated
  using (app.is_company_member(company_id));
create policy branches_insert on public.branches for insert to authenticated
  with check (app.can_manage_company(company_id));
create policy branches_update on public.branches for update to authenticated
  using (app.can_manage_company(company_id)) with check (app.can_manage_company(company_id));
create policy branches_delete on public.branches for delete to authenticated
  using (app.can_manage_company(company_id));

-- Administradores de la plataforma: cada uno se ve a sí mismo; se asignan con migraciones o SQL de servicio
grant select on public.platform_admins to authenticated;
create policy platform_admins_self on public.platform_admins for select to authenticated
  using (user_id = app.current_user_id());

-- Auditoría: solo lectura para dueño y admin de la empresa; nadie escribe desde la app
grant select on public.audit_log to authenticated;
create policy audit_log_read on public.audit_log for select to authenticated
  using (company_id is not null and app.can_manage_company(company_id));

-- RPC expuestas
grant execute on function public.app_create_company(text, text, text, text, text) to authenticated;
