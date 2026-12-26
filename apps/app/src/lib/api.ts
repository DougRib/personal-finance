import { Platform } from 'react-native';
import { defaultServerUrl } from './config';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const connection = {
  serverUrl: defaultServerUrl(),
  /** Só no app nativo. */
  token: null as string | null,
  onSessionExpired: () => {},
};

export async function api<T = void>(
  path: string,
  { method = 'GET', body }: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: object } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'x-mw': Platform.OS === 'web' ? 'web' : 'native' };
  if (connection.token) headers.authorization = `Bearer ${connection.token}`;
  if (body) headers['content-type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${connection.serverUrl}/api${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'offline', 'Não foi possível falar com o servidor.');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new ApiError(response.status, data?.code ?? 'internal', data?.message ?? 'Algo deu errado.');
    if (error.code === 'unauthenticated') connection.onSessionExpired();
    throw error;
  }
  return data as T;
}
