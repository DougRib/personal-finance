import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { client, createTestApp, PASSWORD, signUp } from './helpers';

describe('perfil e painel', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.app.close());

  it('guarda o nome no cadastro e permite trocar', async () => {
    const res = await client(t.app).post('/api/auth/register', { email: 'nome@teste.dev', password: PASSWORD, name: '  Ana Souza ' });
    expect(res.body.user.name).toBe('Ana Souza');
    const me = client(t.app, res.body.token);
    expect((await me.patch('/api/auth/me', { name: 'Aninha' })).body.name).toBe('Aninha');
    expect((await me.get('/api/auth/me')).body.name).toBe('Aninha');
    expect((await me.patch('/api/auth/me', { name: '   ' })).status).toBe(400);
    expect((await client(t.app).patch('/api/auth/me', { name: 'x' })).status).toBe(401);
  });

  it('quem não informou nome continua entrando', async () => {
    const user = await signUp(t.app, 'semnome@teste.dev');
    expect(user.user.name).toBeNull();
  });

  it('traz o saldo dos últimos meses e o comprometido dos próximos', async () => {
    const user = await signUp(t.app, 'painel@teste.dev');
    const account = (await user.post('/api/accounts', { name: 'B', kind: 'checking', openingCents: 1000 })).body.id;
    await user.post('/api/transactions', { kind: 'income', accountId: account, amountCents: 500, date: '2027-02-05', description: 'x', categoryId: null });
    await user.post('/api/bills', { direction: 'pay', name: 'Luz', amountCents: 100, categoryId: null, dueDay: 1, recurrence: 'monthly', startMonth: '2027-03' });
    const card = (await user.post('/api/cards', { name: 'C', limitCents: 10000, closingDay: 25, dueDay: 5 })).body.id;
    await user.post(`/api/cards/${card}/purchases`, { description: 'TV', amountCents: 900, date: '2027-03-01', categoryId: null, installments: 3 });

    const { balanceHistory, committed } = (await user.get('/api/overview?today=2027-03-02')).body;
    expect(balanceHistory).toHaveLength(6);
    expect(balanceHistory.slice(-3)).toEqual([
      { month: '2027-01', balanceCents: 1000 },
      { month: '2027-02', balanceCents: 1500 },
      { month: '2027-03', balanceCents: 1500 },
    ]);
    expect(committed).toHaveLength(6);
    expect(committed.slice(0, 3)).toEqual([
      { month: '2027-04', billsCents: 100, cardCents: 300 },
      { month: '2027-05', billsCents: 100, cardCents: 300 },
      { month: '2027-06', billsCents: 100, cardCents: 300 },
    ]);
  });
});
