import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, signUp } from './helpers';

describe('contas a pagar e a receber', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  let user: Awaited<ReturnType<typeof signUp>>;
  let account: string;

  const balance = async () => (await user.get('/api/accounts')).body[0].balanceCents;
  const occurrences = async (month: string, today: string) =>
    (await user.get(`/api/occurrences?month=${month}&today=${today}`)).body;
  const bill = (extra: object) => ({
    direction: 'pay', name: 'Conta', amountCents: 10000, categoryId: null,
    dueDay: 31, recurrence: 'monthly', startMonth: '2027-01', ...extra,
  });

  beforeAll(async () => {
    t = await createTestApp();
    user = await signUp(t.app, 'contas@teste.dev');
    account = (await user.post('/api/accounts', { name: 'Banco', kind: 'checking', openingCents: 100000 })).body.id;
    await user.post('/api/bills', bill({ name: 'Aluguel' }));
  });
  afterAll(() => t.app.close());

  it('mostra as atrasadas de todos os meses, sem duplicar ao consultar de novo', async () => {
    await occurrences('2027-04', '2027-04-02');
    const list = await occurrences('2027-04', '2027-04-02');
    expect(list.map((o: { dueOn: string }) => o.dueOn)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('pagar debita uma única vez, mesmo com dois toques, e desfazer devolve', async () => {
    const [first] = await occurrences('2027-01', '2027-04-02');
    const payment = { accountId: account, amountCents: 10500, date: '2027-04-02' };
    const results = await Promise.all([
      user.post(`/api/occurrences/${first.id}/pay`, payment),
      user.post(`/api/occurrences/${first.id}/pay`, payment),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await balance()).toBe(89500);
    const [paid] = await occurrences('2027-01', '2027-04-02');
    expect(paid).toMatchObject({ paidOn: '2027-04-02', amountCents: 10500 });

    expect((await user.post(`/api/occurrences/${first.id}/unpay`)).status).toBe(200);
    expect(await balance()).toBe(100000);
  });

  it('apagar o lançamento do pagamento reabre a conta', async () => {
    const [first] = await occurrences('2027-01', '2027-04-02');
    await user.post(`/api/occurrences/${first.id}/pay`, { accountId: account, amountCents: 10000, date: '2027-04-02' });
    const [tx] = (await user.get('/api/transactions?month=2027-04')).body;
    await user.del(`/api/transactions/${tx.id}`);
    expect((await occurrences('2027-01', '2027-04-02'))[0].paidOn).toBeNull();
  });

  it('receber uma entrada credita o banco', async () => {
    await user.post('/api/bills', bill({ direction: 'receive', name: 'Salário', amountCents: 300000, dueDay: 5, recurrence: 'once', startMonth: '2027-04' }));
    const salary = (await occurrences('2027-04', '2027-04-02')).find((o: { name: string }) => o.name === 'Salário');
    await user.post(`/api/occurrences/${salary.id}/pay`, { accountId: account, amountCents: 300000, date: '2027-04-05' });
    expect(await balance()).toBe(400000);
  });

  it('o painel soma o que falta, inclusive atrasadas', async () => {
    const res = await user.get('/api/overview?today=2027-04-06');
    expect(res.body.forecast).toEqual({ availableCents: 400000, toReceiveCents: 0, toPayCents: 40000, freeCents: 360000 });
    expect(res.body.cashflow).toHaveLength(6);
    expect(res.body.cashflow.at(-1)).toEqual({ month: '2027-04', incomeCents: 300000, expenseCents: 0 });
  });

  it('editar o valor vale do mês atual em diante; excluir mantém o que foi pago', async () => {
    const [first] = await occurrences('2027-01', '2027-04-02');
    await user.post(`/api/occurrences/${first.id}/pay`, { accountId: account, amountCents: 10000, date: '2027-04-02' });
    const [template] = (await user.get('/api/bills')).body.filter((b: { name: string }) => b.name === 'Aluguel');
    const today = new Date().toISOString().slice(0, 10);
    expect((await user.patch(`/api/bills/${template.id}?today=2027-04-06`, { amountCents: 12000 })).status).toBe(200);
    const amounts = (await occurrences('2027-05', '2027-04-06')).map((o: { amountCents: number }) => o.amountCents);
    expect(amounts).toEqual([12000]);
    expect(today).toBeTruthy();

    expect((await user.del(`/api/bills/${template.id}`)).status).toBe(204);
    const left = (await occurrences('2027-04', '2027-04-06')).filter((o: { name: string }) => o.name === 'Aluguel');
    expect(left).toEqual([]);
    expect((await occurrences('2027-01', '2027-04-06')).map((o: { paidOn: string }) => o.paidOn)).toEqual(['2027-04-02']);
  });

  it('recusa mês absurdamente distante', async () => {
    expect((await user.get('/api/occurrences?month=9999-12&today=2027-04-06')).status).toBe(400);
    expect((await user.post('/api/bills', bill({ startMonth: '1900-01' }))).status).toBe(400);
  });
});
