import { defineConfig } from '@playwright/test';

/**
 * Flujos críticos de punta a punta. Requiere la app en BASE_URL y Supabase local (ver README).
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    trace: 'off',
    // Para usar un Chromium ya instalado (ej. contenedores de CI propios)
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
});
