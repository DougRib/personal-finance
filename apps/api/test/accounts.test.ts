import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, signUp } from './helpers';

describe('bancos e lançamentos', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  let user: Awaited<ReturnType<typeof signUp>>;
  let nubank: string;
  let inter: string;

  const balances = async () => {
    const res = await user.get('/api/accounts');
    return Object.fromEntries(res.body.map((a: { name: string; balanceCents: number }) => [a.name, a.balanceCents]));
  };

  beforeAll(async () => {
    t = await createTestApp();
    user = await signUp(t.app, 'bancos@teste.dev');
    nubank = (await user.post('/api/accounts', { name: 'Nubank', kind: 'checking', openingCents: 100000 })).body.id;
    inter = (await user.post('/api/accounts', { name: 'Inter', kind: 'checking', openingCents: 5000 })).body.id;
  });
  afterAll(() => t.app.close());

  it('lança gasto e entrada no saldo', async () => {
    const base = { accountId: nubank, date: '2027-01-10', categoryId: null };
    await user.post('/api/transactions', { ...base, kind: 'expense', amountCents: 2500, description: 'Mercado' });
    await user.post('/api/transactions', { ...base, kind: 'income', amountCents: 500, description: 'Reembolso' });
    expect((await balances()).Nubank).toBe(98000);
  });

  it('ajusta o saldo com um lançamento de ajuste', async () => {
    expect((await user.post(`/api/accounts/${nubank}/adjust`, { balanceCents: 90000, date: '2027-01-11' })).status).toBe(200);
    expect((await balances()).Nubank).toBe(90000);
    const list = await user.get('/api/transactions?month=2027-01');
    expect(list.body.filter((x: { kind: string }) => x.kind === 'adjustment')).toMatchObject([{ amountCents: -8000 }]);
  });

  it('transfere sem mudar o total, e apagar uma perna apaga as duas', async () => {
    const res = await user.post('/api/transfers', { fromAccountId: nubank, toAccountId: inter, amountCents: 1000, date: '2027-01-12' });
    expect(res.status).toBe(201);
    expect(await balances()).toEqual({ Nubank: 89000, Inter: 6000 });
    const legs = (await user.get('/api/transactions?month=2027-01')).body.filter((x: { transferId: string | null }) => x.transferId);
    expect(legs).toHaveLength(2);
    expect((await user.del(`/api/transactions/${legs[0].id}`)).status).toBe(204);
    expect(await balances()).toEqual({ Nubank: 90000, Inter: 5000 });
  });

  it('busca por texto e filtra por banco, tratando % como texto', async () => {
    const found = await user.get('/api/transactions?month=2027-01&q=merc');
    expect(found.body.map((x: { description: string }) => x.description)).toEqual(['Mercado']);
    expect((await user.get('/api/transactions?month=2027-01&q=%25')).body).toEqual([]);
    expect((await user.get(`/api/transactions?month=2027-01&accountId=${inter}`)).body).toEqual([]);
  });

  it('só exclui banco sem lançamentos', async () => {
    expect((await user.del(`/api/accounts/${nubank}`)).status).toBe(409);
    expect((await user.del(`/api/accounts/${inter}`)).status).toBe(204);
  });

  it('recusa valor fracionado ou negativo', async () => {
    const base = { accountId: nubank, date: '2027-01-10', categoryId: null, kind: 'expense', description: 'x' };
    expect((await user.post('/api/transactions', { ...base, amountCents: 10.5 })).status).toBe(400);
    expect((await user.post('/api/transactions', { ...base, amountCents: -10 })).status).toBe(400);
  });
});
