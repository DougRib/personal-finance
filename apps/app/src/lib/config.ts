import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Nome do app em um só lugar (ainda provisório). */
export const APP_NAME = 'My Wallet';

const API_PORT = 3333;

/**
 * Endereço padrão da API. Na web exportada é o mesmo site; no desenvolvimento,
 * a máquina que serve o Expo.
 */
export function defaultServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web') return __DEV__ ? `http://${window.location.hostname}:${API_PORT}` : '';
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:${API_PORT}`;
}
