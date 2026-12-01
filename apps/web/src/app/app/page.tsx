import { redirect } from 'next/navigation';
import { getCurrentUser } from '@app/auth';
import { getCookieDb } from '@/lib/server/db';
import { getT } from '@/lib/server/i18n';
import { listCompaniesService } from '@/lib/services/companies';
import { LocaleSwitcher } from '../locale-switcher';
import { CreateCompanyForm } from './create-company-form';

export default async function PanelPage() {
  const db = await getCookieDb();
  const user = await getCurrentUser(db);
  if (!user) redirect('/login');
  const [{ locale, t }, companies] = await Promise.all([getT(), listCompaniesService(db, user)]);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold">{t('companies.title')}</h1>
        <LocaleSwitcher />
      </header>
      <p className="text-sm text-muted-foreground">{t('companies.count', { count: companies.length })}</p>
      {companies.length === 0 ? (
        <p>{t('companies.empty')}</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {companies.map((c) => (
            <li key={c.id} className="flex items-center justify-between px-4 py-3">
              <span className="font-medium">{c.name}</span>
              <span className="text-sm text-muted-foreground">
                {t(`companies.role.${c.role}`)} · {c.currency}
              </span>
            </li>
          ))}
        </ul>
      )}
      <CreateCompanyForm locale={locale} />
    </main>
  );
}
