import type { AuthResult, User } from '@mywallet/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, connection } from './api';
import { storage } from './storage';

interface Session {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: User | null;
  /** Nome a saudar logo após entrar; null quando não há apresentação a mostrar. */
  greeting: string | null;
  endGreeting(): void;
  signIn(result: AuthResult): Promise<void>;
  signOut(): Promise<void>;
  /** Encerra localmente, quando o servidor já não reconhece a sessão. */
  forget(): Promise<void>;
  refresh(): Promise<void>;
}

const SessionContext = createContext<Session | null>(null);
const TOKEN_KEY = 'mw_token';
const SERVER_KEY = 'mw_server';

export async function saveServerUrl(url: string) {
  connection.serverUrl = url.trim().replace(/\/+$/, '');
  await storage.set(SERVER_KEY, connection.serverUrl);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [status, setStatus] = useState<Session['status']>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [greeting, setGreeting] = useState<string | null>(null);
  const endGreeting = useCallback(() => setGreeting(null), []);

  const forget = useCallback(async () => {
    connection.token = null;
    await storage.set(TOKEN_KEY, null);
    client.clear();
    setUser(null);
    setGreeting(null);
    setStatus('signedOut');
  }, [client]);

  const refresh = useCallback(async () => {
    setUser(await api<User>('/auth/me'));
    setStatus('signedIn');
  }, []);

  useEffect(() => {
    void (async () => {
      connection.serverUrl = (await storage.get(SERVER_KEY)) ?? connection.serverUrl;
      connection.token = await storage.get(TOKEN_KEY);
      await refresh().catch(() => setStatus('signedOut'));
      connection.onSessionExpired = () => void forget();
    })();
  }, [forget, refresh]);

  const value = useMemo<Session>(
    () => ({
      status,
      user,
      greeting,
      endGreeting,
      refresh,
      forget,
      async signIn(result) {
        connection.token = result.token ?? null;
        if (result.token) await storage.set(TOKEN_KEY, result.token);
        setUser(result.user);
        // Só o primeiro nome, para a saudação caber em qualquer tela.
        setGreeting(result.user.name?.split(' ')[0] ?? '');
        setStatus('signedIn');
      },
      async signOut() {
        await api('/auth/logout', { method: 'POST' }).catch(() => {});
        await forget();
      },
    }),
    [status, user, greeting, endGreeting, refresh, forget],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession fora do SessionProvider');
  return session;
}
