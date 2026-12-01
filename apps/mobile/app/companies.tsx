import { useEffect, useState } from 'react';
import { FlatList, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { Company } from '@app/core';
import { ApiError } from '@app/api-client';
import { signOut } from '@app/auth';
import { translateError } from '@app/i18n';
import { colors, fontSize, spacing } from '@app/tokens';
import { Button } from '@app/ui-native';
import { useI18n } from '../src/lib/i18n';
import { api, db } from '../src/lib/services';

export default function CompaniesScreen() {
  const { t, setPreferred } = useI18n();
  const palette = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [companies, setCompanies] = useState<Company[] | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  useEffect(() => {
    // El idioma elegido en el perfil (también desde la web) manda sobre el del teléfono
    api.me().then((me) => setPreferred(me.locale)).catch(() => {});
    api
      .listCompanies()
      .then(setCompanies)
      .catch((e) => setErrorKey(e instanceof ApiError ? e.key : 'errors.unexpected'));
  }, [setPreferred]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
      <View style={{ flex: 1, padding: spacing.xl, gap: spacing.md }}>
        <Text style={{ fontSize: fontSize['2xl'], fontWeight: '700', color: palette.foreground }}>{t('companies.title')}</Text>
        {errorKey && <Text style={{ color: palette.danger }}>{translateError(t, errorKey)}</Text>}
        {companies === null && !errorKey && <Text style={{ color: palette.mutedForeground }}>{t('common.loading')}</Text>}
        <FlatList
          data={companies ?? []}
          keyExtractor={(c) => c.id}
          ListEmptyComponent={companies ? <Text style={{ color: palette.mutedForeground }}>{t('companies.empty')}</Text> : undefined}
          renderItem={({ item }) => (
            <View style={{ paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: palette.border }}>
              <Text style={{ fontSize: fontSize.md, fontWeight: '600', color: palette.foreground }}>{item.name}</Text>
              <Text style={{ color: palette.mutedForeground }}>
                {t(`companies.role.${item.role}`)} · {item.currency}
              </Text>
            </View>
          )}
        />
        <Button
          title={t('auth.signOut')}
          variant="secondary"
          onPress={async () => {
            await signOut(db);
            router.replace('/');
          }}
        />
      </View>
    </SafeAreaView>
  );
}
