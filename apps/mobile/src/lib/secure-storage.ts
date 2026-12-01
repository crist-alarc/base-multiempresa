import * as SecureStore from 'expo-secure-store';
import type { SessionStorage } from '@app/db';

/**
 * La sesión se guarda cifrada en el dispositivo (Keychain en iOS, Keystore en Android).
 * SecureStore admite valores chicos, así que la sesión se parte en trozos.
 */
const CHUNK = 1800;
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

export const secureStorage: SessionStorage = {
  async getItem(key) {
    const count = Number(await SecureStore.getItemAsync(`${safe(key)}.n`));
    if (!count) return null;
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${safe(key)}.${i}`)));
    return parts.some((p) => p === null) ? null : parts.join('');
  },
  async setItem(key, value) {
    await this.removeItem(key);
    const parts = value.match(new RegExp(`.{1,${CHUNK}}`, 'gs')) ?? [''];
    await Promise.all(parts.map((p, i) => SecureStore.setItemAsync(`${safe(key)}.${i}`, p)));
    await SecureStore.setItemAsync(`${safe(key)}.n`, String(parts.length));
  },
  async removeItem(key) {
    const count = Number(await SecureStore.getItemAsync(`${safe(key)}.n`));
    await Promise.all(Array.from({ length: count || 0 }, (_, i) => SecureStore.deleteItemAsync(`${safe(key)}.${i}`)));
    await SecureStore.deleteItemAsync(`${safe(key)}.n`);
  },
};
