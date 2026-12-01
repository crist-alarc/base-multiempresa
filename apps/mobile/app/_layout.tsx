import '../src/polyfills';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { I18nProvider } from '../src/lib/i18n';

export default function RootLayout() {
  return (
    <I18nProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </I18nProvider>
  );
}
