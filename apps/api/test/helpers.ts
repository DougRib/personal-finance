import type { AuthResult } from '@mywallet/contracts';
import type { FastifyInstance, InjectOptions } from 'fastify';
import { createDatabase } from '../src/db/database';
import { buildServer } from '../src/http/server';
import type { Config } from '../src/config';

export async function createTestApp(overrides: Partial<Config> = {}) {
  const database = await createDatabase({});
  const app = await buildServer(database, {
    encryptionKey: Buffer.alloc(32, 7),
    allowSignup: true,
    cookieSecure: false,
    corsOrigins: [],
    authRateLimit: 1000,
    logger: false,
    ...overrides,
  });
  return { app, database };
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export function client(app: FastifyInstance, token?: string) {
  const request = async (method: Method, url: string, body?: object) => {
    const options: InjectOptions = {
      method,
      url,
      headers: { 'x-mw': 'native', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      ...(body ? { payload: body } : {}),
    };
    const res = await app.inject(options);
    return { status: res.statusCode, body: res.body ? res.json() : null };
  };
  return {
    get: (url: string) => request('GET', url),
    post: (url: string, body?: object) => request('POST', url, body),
    patch: (url: string, body: object) => request('PATCH', url, body),
    del: (url: string, body?: object) => request('DELETE', url, body),
  };
}

export const PASSWORD = 'senha-ficticia-123';

export async function signUp(app: FastifyInstance, email: string) {
  const res = await client(app).post('/api/auth/register', { email, password: PASSWORD });
  if (res.status !== 201) throw new Error(`cadastro falhou: ${res.status} ${JSON.stringify(res.body)}`);
  const { user, token } = res.body as AuthResult;
  return { user, token: token!, ...client(app, token) };
}
