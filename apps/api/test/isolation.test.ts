import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, PASSWORD, signUp } from './helpers';

describe('isolamento entre usuários', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  let ana: Awaited<ReturnType<typeof signUp>>;
  let bia: Awaited<ReturnType<typeof signUp>>;
  let anaAccount: string;
  let anaBill: string;
  let anaOccurrence: string;
  let anaCategory: string;
  let biaAccount: string;

  beforeAll(async () => {
    t = await createTestApp();
    ana = await signUp(t.app, 'ana@teste.dev');
    bia = await signUp(t.app, 'bia@teste.dev');
    anaAccount = (await ana.post('/api/accounts', { name: 'Ana', kind: 'checking', openingCents: 1000 })).body.id;
    biaAccount = (await bia.post('/api/accounts', { name: 'Bia', kind: 'checking', openingCents: 1000 })).body.id;
    anaCategory = (await ana.get('/api/categories')).body[0].id;
    anaBill = (await ana.post('/api/bills', { direction: 'pay', name: 'Luz', amountCents: 100, categoryId: null, dueDay: 1, recurrence: 'once', startMonth: '2027-01' })).body.id;
    anaOccurrence = (await ana.get('/api/occurrences?month=2027-01&today=2027-01-01')).body[0].id;
  });
  afterAll(() => t.app.close());

  it('não lista nada de outro usuário', async () => {
    expect((await bia.get('/api/accounts')).body.map((a: { name: string }) => a.name)).toEqual(['Bia']);
    expect((await bia.get('/api/bills')).body).toEqual([]);
    expect((await bia.get('/api/occurrences?month=2027-01&today=2027-01-01')).body).toEqual([]);
  });

  it('responde 404 para IDs de outro usuário', async () => {
    const tx = { kind: 'expense', amountCents: 1, date: '2027-01-01', description: 'x', categoryId: null };
    const attempts = [
      bia.patch(`/api/accounts/${anaAccount}`, { name: 'x' }),
      bia.del(`/api/accounts/${anaAccount}`),
      bia.post(`/api/accounts/${anaAccount}/adjust`, { balanceCents: 0, date: '2027-01-01' }),
      bia.post('/api/transactions', { ...tx, accountId: anaAccount }),
      bia.post('/api/transactions', { ...tx, accountId: biaAccount, categoryId: anaCategory }),
      bia.post('/api/transfers', { fromAccountId: biaAccount, toAccountId: anaAccount, amountCents: 1, date: '2027-01-01' }),
      bia.patch(`/api/bills/${anaBill}?today=2027-01-01`, { name: 'x' }),
      bia.del(`/api/bills/${anaBill}`),
      bia.post(`/api/occurrences/${anaOccurrence}/pay`, { accountId: biaAccount, amountCents: 1, date: '2027-01-01' }),
      bia.patch(`/api/occurrences/${anaOccurrence}`, { amountCents: 1 }),
    ];
    expect((await Promise.all(attempts)).map((r) => r.status)).toEqual(Array(attempts.length).fill(404));
  });

  it('o banco filtra por dono mesmo sem WHERE (RLS)', async () => {
    const rows = await t.database.scoped(bia.user.id, (tx) => tx.execute(sql`select name from accounts`));
    expect(rows.rows).toEqual([{ name: 'Bia' }]);
    await expect(t.database.scoped(bia.user.id, (tx) => tx.execute(sql`select * from users`))).rejects.toThrow();
  });

  it('exporta só os próprios dados, sem segredos, e exclui a conta', async () => {
    const data = (await ana.get('/api/export')).body;
    expect(data.accounts.map((a: { name: string }) => a.name)).toEqual(['Ana']);
    expect(JSON.stringify(data)).not.toMatch(/password|argon2|totp/i);

    expect((await ana.del('/api/me', { password: 'errada' })).status).toBe(403);
    expect((await ana.del('/api/me', { password: PASSWORD })).status).toBe(204);
    expect((await ana.get('/api/auth/me')).status).toBe(401);
    expect((await bia.get('/api/accounts')).body).toHaveLength(1);
  });
});
