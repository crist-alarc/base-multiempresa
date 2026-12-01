import type { Metadata, Viewport } from 'next';
import { cssVariables } from '@app/tokens';
import { getT } from '@/lib/server/i18n';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t('app.name'), description: t('app.tagline') };
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

const themeCss = `:root{${cssVariables('light')}}@media (prefers-color-scheme: dark){:root{${cssVariables('dark')}}}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getT();
  return (
    <html lang={locale}>
      <head>
        <style>{themeCss}</style>
      </head>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
