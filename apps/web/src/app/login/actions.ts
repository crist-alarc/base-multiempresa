'use server';

import { redirect } from 'next/navigation';
import { AppError } from '@app/core';
import { signIn } from '@app/auth';
import { getCookieDb } from '@/lib/server/db';

export type LoginState = { errorKey?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn(await getCookieDb(), String(formData.get('email') ?? ''), String(formData.get('password') ?? ''));
  } catch (error) {
    return { errorKey: error instanceof AppError ? error.key : 'errors.unexpected' };
  }
  redirect('/app');
}
