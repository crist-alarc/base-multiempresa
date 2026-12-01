import { SUPPORTED_LOCALES } from '@app/i18n';
import { getT } from '@/lib/server/i18n';
import { changeLocale } from './locale-actions';

/** Nombre de cada idioma en su propio idioma (no se traduce). */
const languageName = (locale: string) =>
  new Intl.DisplayNames([locale], { type: 'language' }).of(locale) ?? locale;

export async function LocaleSwitcher() {
  const { locale, t } = await getT();
  return (
    <form action={changeLocale} className="flex items-center gap-2 text-sm">
      <label htmlFor="locale" className="text-muted-foreground">
        {t('settings.language')}
      </label>
      <select id="locale" name="locale" defaultValue={locale} className="rounded-md border border-border bg-background px-2 py-1">
        {SUPPORTED_LOCALES.map((l) => (
          <option key={l} value={l}>
            {languageName(l)}
          </option>
        ))}
      </select>
      <button type="submit" className="rounded-md border border-border px-2 py-1">
        {t('common.save')}
      </button>
    </form>
  );
}
