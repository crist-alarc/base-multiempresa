'use client';

import { useActionState } from 'react';
import { Button } from '@app/ui';
import { COUNTRY_CODES } from '@app/core';
import { createTranslator, translateError } from '@app/i18n';
import { createCompanyAction, type CreateCompanyState } from './actions';

export function CreateCompanyForm({ locale }: { locale: string }) {
  const t = createTranslator(locale);
  const [state, action, pending] = useActionState<CreateCompanyState, FormData>(createCompanyAction, {});
  // Nombre de cada país en el idioma de quien mira (Intl, sin textos escritos a mano)
  const countryName = new Intl.DisplayNames([locale], { type: 'region' });
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-sm">
        {t('companies.name')}
        <input name="name" required minLength={2} maxLength={120} className="rounded-md border border-border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        {t('companies.country')}
        <select name="countryCode" className="rounded-md border border-border bg-background px-3 py-2">
          {COUNTRY_CODES.map((code) => (
            <option key={code} value={code}>
              {countryName.of(code)}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" disabled={pending}>
        {t('companies.create')}
      </Button>
      {state.errorKey && (
        <p role="alert" className="w-full text-sm text-danger">
          {translateError(t, state.errorKey)}
        </p>
      )}
    </form>
  );
}
