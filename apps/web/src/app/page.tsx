import Link from 'next/link';
import { getT } from '@/lib/server/i18n';
import { LocaleSwitcher } from './locale-switcher';

export default async function HomePage() {
  const { t } = await getT();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-16">
      <h1 className="font-heading text-4xl font-bold">{t('app.name')}</h1>
      <p className="text-lg text-muted-foreground">{t('app.tagline')}</p>
      <div>
        <Link href="/login" className="inline-flex h-10 items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">
          {t('auth.signIn')}
        </Link>
      </div>
      <LocaleSwitcher />
    </main>
  );
}
