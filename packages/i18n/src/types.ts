import type { esCL } from './messages/es-CL';

/** Misma forma que el idioma base, con cualquier texto. */
type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
export type Messages = Shape<typeof esCL>;

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Todas las claves válidas, ej. 'companies.title' o 'errors.auth.forbidden'. */
export type MessageKey = Leaves<Messages>;
