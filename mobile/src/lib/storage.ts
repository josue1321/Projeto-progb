import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// SecureStore (Keychain / Keystore) on devices; localStorage when running in the browser.
export const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') return localStorage.setItem(key, value);
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') return localStorage.removeItem(key);
    await SecureStore.deleteItemAsync(key);
  },
};
