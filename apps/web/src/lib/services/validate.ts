import type { z } from 'zod';
import { AppError, fieldErrors } from '@app/core';

/** Valida una entrada con su contrato; los errores salen con claves de traducción por campo. */
export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError('errors.validation.invalid', 422, { fields: fieldErrors(result.error) as never });
  }
  return result.data;
}
