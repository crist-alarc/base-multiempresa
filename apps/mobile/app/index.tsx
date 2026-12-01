import { useState } from 'react';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TextInput, useColorScheme, View } from 'react-native';
import { AppError } from '@app/core';
import { signIn } from '@app/auth';
import { translateError } from '@app/i18n';
import { colors, fontSize, radius, spacing } from '@app/tokens';
import { Button } from '@app/ui-native';
import { useI18n } from '../src/lib/i18n';
import { db } from '../src/lib/services';

export default function LoginScreen() {
  const { t } = useI18n();
  const palette = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const input = {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.md,
    padding: spacing.md,
    color: palette.foreground,
    fontSize: fontSize.md,
  } as const;

  async function submit() {
    setLoading(true);
    setErrorKey(null);
    try {
      await signIn(db, email.trim(), password);
      router.replace('/companies');
    } catch (error) {
      setErrorKey(error instanceof AppError ? error.key : 'errors.unexpected');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
      <View style={{ padding: spacing.xl, gap: spacing.md }}>
        <Text style={{ fontSize: fontSize['2xl'], fontWeight: '700', color: palette.foreground }}>{t('auth.signIn')}</Text>
        <TextInput
          style={input}
          placeholder={t('auth.email')}
          placeholderTextColor={palette.mutedForeground}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={input}
          placeholder={t('auth.password')}
          placeholderTextColor={palette.mutedForeground}
          secureTextEntry
          autoComplete="password"
          value={password}
          onChangeText={setPassword}
        />
        {errorKey && <Text style={{ color: palette.danger }}>{translateError(t, errorKey)}</Text>}
        <Button title={t('auth.signIn')} loading={loading} onPress={submit} />
      </View>
    </SafeAreaView>
  );
}
