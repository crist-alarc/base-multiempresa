/**
 * Tokens de diseño compartidos por la web (Tailwind/CSS) y la app móvil (React Native).
 * Cambiar la marca = cambiar estos valores. Nunca colores ni tipografías sueltos en las pantallas.
 */
export const colors = {
  light: {
    primary: '#2563eb',
    primaryForeground: '#ffffff',
    background: '#ffffff',
    foreground: '#0f172a',
    muted: '#f1f5f9',
    mutedForeground: '#64748b',
    border: '#e2e8f0',
    danger: '#dc2626',
    success: '#16a34a',
  },
  dark: {
    primary: '#3b82f6',
    primaryForeground: '#ffffff',
    background: '#0b1120',
    foreground: '#f1f5f9',
    muted: '#1e293b',
    mutedForeground: '#94a3b8',
    border: '#334155',
    danger: '#f87171',
    success: '#4ade80',
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)['light'];

export const fonts = {
  body: 'Inter',
  heading: 'Plus Jakarta Sans',
} as const;

/** Espaciado en px (múltiplos de 4). */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 32 } as const;
export const radius = { sm: 6, md: 10, lg: 16, full: 9999 } as const;
export const fontSize = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, '2xl': 28 } as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/** Variables CSS (`--primary: #2563eb; …`) para la web; Tailwind las lee como `bg-primary`. */
export function cssVariables(scheme: ColorScheme): string {
  return Object.entries(colors[scheme])
    .map(([name, value]) => `--${kebab(name)}: ${value};`)
    .join(' ');
}
