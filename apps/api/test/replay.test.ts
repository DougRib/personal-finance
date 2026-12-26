import { generate } from 'otplib';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { client, createTestApp, PASSWORD, signUp } from './helpers';

// Relógio parado no meio de um intervalo de 30 s: os códigos ficam previsíveis.
const NOW = new Date('2027-01-01T12:00:10Z');
const codeAt = (secret: string, offsetSeconds = 0) =>
  generate({ secret, epoch: Math.floor(NOW.getTime() / 1000) + offsetSeconds });

describe('códigos de uso único', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    t = await createTestApp();
  });
  afterAll(async () => {
    vi.useRealTimers();
    await t.app.close();
  });

  async function withTotp(email: string, enableOffset: number) {
    const user = await signUp(t.app, email);
    const { secret } = (await user.post('/api/auth/2fa/setup')).body;
    const enabled = await user.post('/api/auth/2fa/enable', { code: await codeAt(secret, enableOffset) });
    expect(enabled.status).toBe(200);
    const login = (code: string) => client(t.app).post('/api/auth/login', { email, password: PASSWORD, code });
    return { secret, login, recoveryCodes: enabled.body.recoveryCodes as string[] };
  }

  it('um código do autenticador não vale duas vezes', async () => {
    const { secret, login } = await withTotp('totp@teste.dev', 0);
    // O código que ativou o 2FA já foi usado.
    expect((await login(await codeAt(secret))).status).toBe(401);
    const next = await codeAt(secret, 30);
    expect((await login(next)).status).toBe(200);
    expect((await login(next)).status).toBe(401);
    // Nem um código anterior ao último aceito.
    expect((await login(await codeAt(secret, -30))).status).toBe(401);
  });

  it('o mesmo código enviado ao mesmo tempo abre uma sessão só', async () => {
    const { secret, login } = await withTotp('corrida@teste.dev', -30);
    const code = await codeAt(secret);
    const results = await Promise.all([login(code), login(code), login(code)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401, 401]);
  });

  it('o mesmo código de recuperação enviado ao mesmo tempo abre uma sessão só', async () => {
    const { login, recoveryCodes } = await withTotp('recuperacao@teste.dev', 0);
    const code = recoveryCodes[0]!;
    const results = await Promise.all([login(code), login(code), login(code)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401, 401]);
    // Os outros códigos continuam valendo.
    expect((await login(recoveryCodes[1]!)).status).toBe(200);
  });
});

describe('cadastro fechado', () => {
  it('dois primeiros cadastros simultâneos criam um usuário só', async () => {
    const t = await createTestApp({ allowSignup: false });
    const register = (email: string) => client(t.app).post('/api/auth/register', { email, password: PASSWORD });
    const results = await Promise.all([register('um@teste.dev'), register('dois@teste.dev')]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 403]);
    await t.app.close();
  });
});
