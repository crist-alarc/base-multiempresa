import type { DbConfig } from '@app/db';

export const dbConfig: DbConfig = {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  publishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
};

export const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
