/**
 * Fechas y horas (directrices, sección 9): se guardan en UTC (`timestamptz`) y se muestran en la zona
 * horaria de la empresa con el idioma de quien mira.
 */
export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function formatDateTime(
  utc: Date | string,
  timezone: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
): string {
  const date = typeof utc === 'string' ? new Date(utc) : utc;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: timezone }).format(date);
}

/** Fecha local (AAAA-MM-DD) de un instante en una zona horaria. */
export function localDate(utc: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(utc);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
