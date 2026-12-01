'use client';

import { useActionState } from 'react';
import { Button } from '@app/ui';
import { createTranslator, translateError } from '@app/i18n';
import { loginAction, type LoginState } from './actions';

export function LoginForm({ locale }: { locale: string }) {
  const t = createTranslator(locale);
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        {t('auth.email')}
        <input name="email" type="email" required autoComplete="email" className="rounded-md border border-border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        {t('auth.password')}
        <input name="password" type="password" required autoComplete="current-password" className="rounded-md border border-border px-3 py-2" />
      </label>
      {state.errorKey && (
        <p role="alert" className="text-sm text-danger">
          {translateError(t, state.errorKey)}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? t('common.loading') : t('auth.signIn')}
      </Button>
    </form>
  );
}
