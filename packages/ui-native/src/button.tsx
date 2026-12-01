import { ActivityIndicator, Pressable, Text, useColorScheme, type PressableProps } from 'react-native';
import { colors, fontSize, radius, spacing } from '@app/tokens';

/** Botón del móvil, con los mismos tokens que la web. Sin lógica de negocio. */
export function Button({
  title,
  loading = false,
  variant = 'primary',
  disabled,
  ...props
}: PressableProps & { title: string; loading?: boolean; variant?: 'primary' | 'secondary' }) {
  const palette = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => ({
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
        borderWidth: primary ? 0 : 1,
        borderColor: palette.border,
        backgroundColor: primary ? palette.primary : palette.background,
        opacity: pressed || disabled ? 0.7 : 1,
      })}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={primary ? palette.primaryForeground : palette.foreground} />
      ) : (
        <Text style={{ color: primary ? palette.primaryForeground : palette.foreground, fontSize: fontSize.md, fontWeight: '600' }}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
