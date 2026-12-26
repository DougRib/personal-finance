import { generate } from 'otplib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { client, createTestApp, PASSWORD, signUp } from './helpers';

describe('autenticação', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.app.close());

  it('não revela se o e-mail existe', async () => {
    await signUp(t.app, 'a@teste.dev');
    const wrong = await client(t.app).post('/api/auth/login', { email: 'a@teste.dev', password: 'errada' });
    const unknown = await client(t.app).post('/api/auth/login', { email: 'x@teste.dev', password: 'errada' });
    expect(wrong.status).toBe(401);
    expect(unknown).toEqual(wrong);
  });

  it('exige senha com 12 caracteres', async () => {
    const res = await client(t.app).post('/api/auth/register', { email: 'c@teste.dev', password: 'curta' });
    expect(res.status).toBe(400);
  });

  it('encerra a sessão no logout', async () => {
    const user = await signUp(t.app, 'b@teste.dev');
    expect((await user.get('/api/auth/me')).status).toBe(200);
    await user.post('/api/auth/logout');
    expect((await user.get('/api/auth/me')).status).toBe(401);
  });

  it('passa a exigir o código depois de ativar o 2FA, e aceita código de recuperação uma vez', async () => {
    const user = await signUp(t.app, 'd@teste.dev');
    const setup = await user.post('/api/auth/2fa/setup');
    const code = await generate({ secret: setup.body.secret });
    const enabled = await user.post('/api/auth/2fa/enable', { code });
    expect(enabled.status).toBe(200);
    expect(enabled.body.recoveryCodes).toHaveLength(8);

    const login = { email: 'd@teste.dev', password: PASSWORD };
    const without = await client(t.app).post('/api/auth/login', login);
    expect(without.body.code).toBe('totp_required');
    expect((await client(t.app).post('/api/auth/login', { ...login, code: '000000' })).status).toBe(401);
    const recovery = { ...login, code: enabled.body.recoveryCodes[0] };
    expect((await client(t.app).post('/api/auth/login', recovery)).status).toBe(200);
    expect((await client(t.app).post('/api/auth/login', recovery)).status).toBe(401);
  });

  it('na web usa cookie httpOnly, sem devolver o token, e exige o cabeçalho próprio para gravar', async () => {
    const res = await t.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      headers: { 'x-mw': 'web' },
      payload: { email: 'e@teste.dev', password: PASSWORD },
    });
    expect(res.json().token).toBeUndefined();
    const cookie = res.cookies.find((c) => c.name === 'mw_session')!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe('Strict');

    const forged = await t.app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies: { mw_session: cookie.value },
    });
    expect(forged.statusCode).toBe(403);
  });
});

describe('proteções do cadastro e do login', () => {
  it('sem ALLOW_SIGNUP só o primeiro usuário se cadastra', async () => {
    const t = await createTestApp({ allowSignup: false });
    await signUp(t.app, 'dono@teste.dev');
    const second = await client(t.app).post('/api/auth/register', { email: 'outro@teste.dev', password: PASSWORD });
    expect(second.status).toBe(403);
    await t.app.close();
  });

  it('limita tentativas de login', async () => {
    const t = await createTestApp({ authRateLimit: 5 });
    const attempt = () => client(t.app).post('/api/auth/login', { email: 'z@teste.dev', password: 'errada' });
    for (let i = 0; i < 5; i++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
    await t.app.close();
  });
});
