import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Preferências do aparelho. No celular ficam no cofre do sistema (Keychain ou
 * Keystore). Na web o token de sessão nunca passa por aqui: vai em cookie.
 */
export const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return window.localStorage.getItem(key);
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string | null): Promise<void> {
    if (Platform.OS === 'web') {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
      return;
    }
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
  },
};
