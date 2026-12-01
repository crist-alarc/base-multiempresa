import { getT } from '@/lib/server/i18n';
import { LoginForm } from './login-form';

export default async function LoginPage() {
  const { locale, t } = await getT();
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-16">
      <h1 className="font-heading text-2xl font-bold">{t('auth.signIn')}</h1>
      <LoginForm locale={locale} />
    </main>
  );
}
