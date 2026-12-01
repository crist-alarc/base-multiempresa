import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Paquetes del monorepo escritos en TypeScript
  transpilePackages: ['@app/core', '@app/db', '@app/auth', '@app/i18n', '@app/notifications', '@app/tokens', '@app/ui'],
  // Next.js estándar (sin funciones exclusivas de Vercel): también corre en Docker/Cloud Run (portabilidad)
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
};

export default nextConfig;
