import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCompany, createTestDatabase, createUser, Session, type TestDatabase } from './db';

/**
 * Aislamiento entre empresas y permisos por rol (directrices, sección 7).
 * Toda tabla nueva con datos de negocio agrega aquí (o en su propio archivo) sus casos.
 */
let db: TestDatabase;
let ana: Session; // dueña de "Empresa Ana"
let beto: Session; // dueño de "Empresa Beto"
let carla: Session; // admin en la empresa de Ana
let dani: Session; // viewer en la empresa de Ana
let anon: Session;
let companyA: string;
let companyB: string;

beforeAll(async () => {
  db = await createTestDatabase();
  const ids = await Promise.all(
    ['ana@test.cl', 'beto@test.cl', 'carla@test.cl', 'dani@test.cl'].map((e) => createUser(db.pool, e)),
  );
  [ana, beto, carla, dani] = ids.map((id) => new Session(db.pool, id)) as [Session, Session, Session, Session];
  anon = new Session(db.pool, null);
  companyA = await createCompany(ana, 'Empresa Ana');
  companyB = await createCompany(beto, 'Empresa Beto');
  await ana.query(`insert into memberships (company_id, user_id, role) values ($1, $2, 'admin'), ($1, $3, 'viewer')`, [
    companyA,
    carla.userId,
    dani.userId,
  ]);
});

afterAll(async () => {
  await db?.drop();
});

describe('alta de empresa', () => {
  it('crea organización, empresa con valores del país, dueño y sucursal', async () => {
    const [company] = await ana.query(`select * from companies where id = $1`, [companyA]);
    expect(company).toMatchObject({
      slug: 'empresa-ana',
      country_code: 'CL',
      currency: 'CLP',
      default_locale: 'es-CL',
      timezone: 'America/Santiago',
    });
    const branches = await ana.query(`select id from branches where company_id = $1`, [companyA]);
    expect(branches).toHaveLength(1);
  });

  it('el slug no se repite', async () => {
    const other = await createCompany(beto, 'Empresa Ana');
    const [row] = await beto.query<{ slug: string }>(`select slug from companies where id = $1`, [other]);
    expect(row!.slug).toBe('empresa-ana-2');
  });

  it('acepta moneda e idioma distintos a los del país', async () => {
    const [row] = await ana.query<{ id: string }>(`select app_create_company('Filial', 'CL', 'USD', 'en-US') as id`);
    const [company] = await ana.query(`select currency, default_locale from companies where id = $1`, [row!.id]);
    expect(company).toEqual({ currency: 'USD', default_locale: 'en-US' });
  });

  it('errores con clave de traducción', async () => {
    await expect(ana.query(`select app_create_company('X Y', 'AR')`)).rejects.toThrow('errors.company.countryDisabled');
    await expect(ana.query(`select app_create_company('X Y', 'CL', 'JPY')`)).rejects.toThrow(
      'errors.company.currencyDisabled',
    );
    await expect(ana.query(`select app_create_company('X Y', 'CL', null, 'fr-FR')`)).rejects.toThrow(
      'errors.company.localeDisabled',
    );
    await expect(anon.query(`select app_create_company('X Y', 'CL')`)).rejects.toThrow();
  });
});

describe('aislamiento entre empresas', () => {
  it('cada uno ve solo sus empresas', async () => {
    const seenByBeto = await beto.query<{ id: string }>(`select id from companies`);
    expect(seenByBeto.map((c) => c.id)).not.toContain(companyA);
    expect(seenByBeto.map((c) => c.id)).toContain(companyB);
  });

  it('no ve membresías, sucursales, perfiles ni auditoría de otra empresa', async () => {
    expect(await beto.query(`select * from memberships where company_id = $1`, [companyA])).toHaveLength(0);
    expect(await beto.query(`select * from branches where company_id = $1`, [companyA])).toHaveLength(0);
    expect(await beto.query(`select * from audit_log where company_id = $1`, [companyA])).toHaveLength(0);
    expect(await beto.query(`select * from profiles where id = $1`, [ana.userId])).toHaveLength(0);
  });

  it('no puede escribir en otra empresa', async () => {
    await expect(
      beto.query(`insert into branches (company_id, name) values ($1, 'Intrusa')`, [companyA]),
    ).rejects.toThrow();
    const updated = await beto.query(`update companies set name = 'Hackeada' where id = $1 returning id`, [companyA]);
    expect(updated).toHaveLength(0);
    await expect(
      beto.query(`insert into memberships (company_id, user_id, role) values ($1, $2, 'owner')`, [companyA, beto.userId]),
    ).rejects.toThrow();
  });

  it('un anónimo solo ve los catálogos', async () => {
    expect(await anon.query(`select code from countries`)).toEqual([{ code: 'CL' }]);
    await expect(anon.query(`select * from companies`)).rejects.toThrow();
    await expect(anon.query(`select * from profiles`)).rejects.toThrow();
  });
});

describe('permisos por rol', () => {
  it('viewer lee pero no edita', async () => {
    expect(await dani.query(`select id from companies where id = $1`, [companyA])).toHaveLength(1);
    const updated = await dani.query(`update companies set name = 'Otra' where id = $1 returning id`, [companyA]);
    expect(updated).toHaveLength(0);
  });

  it('admin edita la empresa pero no su moneda', async () => {
    const updated = await carla.query(`update companies set name = 'Empresa Ana SpA' where id = $1 returning id`, [
      companyA,
    ]);
    expect(updated).toHaveLength(1);
    await expect(carla.query(`update companies set currency = 'USD' where id = $1`, [companyA])).rejects.toThrow();
  });

  it('admin no crea dueños; el dueño sí', async () => {
    const eva = await createUser(db.pool, 'eva@test.cl');
    await expect(
      carla.query(`insert into memberships (company_id, user_id, role) values ($1, $2, 'owner')`, [companyA, eva]),
    ).rejects.toThrow();
    await ana.query(`insert into memberships (company_id, user_id, role) values ($1, $2, 'owner')`, [companyA, eva]);
    await ana.query(`delete from memberships where company_id = $1 and user_id = $2`, [companyA, eva]);
  });

  it('la empresa nunca queda sin dueño', async () => {
    await expect(
      ana.query(`update memberships set role = 'admin' where company_id = $1 and user_id = $2`, [companyA, ana.userId]),
    ).rejects.toThrow('errors.company.lastOwner');
  });

  it('cada persona edita solo su nombre e idioma', async () => {
    await ana.query(`update profiles set locale = 'en-US' where id = $1`, [ana.userId]);
    await expect(ana.query(`update profiles set email = 'x@x.cl' where id = $1`, [ana.userId])).rejects.toThrow();
    const updated = await ana.query(`update profiles set full_name = 'X' where id = $1 returning id`, [beto.userId]);
    expect(updated).toHaveLength(0);
  });
});

describe('auditoría', () => {
  it('registra los cambios con quién los hizo y nadie la modifica', async () => {
    const rows = await ana.query<{ action: string; actor_id: string }>(
      `select action, actor_id from audit_log where company_id = $1 and table_name = 'companies' order by id`,
      [companyA],
    );
    expect(rows.map((r) => r.action)).toEqual(['insert', 'update']);
    expect(rows[1]!.actor_id).toBe(carla.userId);
    await expect(ana.query(`delete from audit_log where company_id = $1`, [companyA])).rejects.toThrow();
    expect(await dani.query(`select id from audit_log where company_id = $1`, [companyA])).toHaveLength(0);
  });
});

describe('RLS en todas las tablas', () => {
  it('ninguna tabla de public queda sin RLS', async () => {
    const rows = await db.pool.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(rows.rows).toEqual([]);
  });
});
