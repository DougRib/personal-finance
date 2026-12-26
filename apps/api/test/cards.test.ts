import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, signUp } from './helpers';

describe('cartão de crédito', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  let user: Awaited<ReturnType<typeof signUp>>;
  let account: string;
  let card: string;
  let category: string;

  const balance = async () => (await user.get('/api/accounts')).body[0].balanceCents;
  const invoice = async (month: string, today = '2027-01-10') =>
    (await user.get(`/api/cards/${card}/invoices/${month}?today=${today}`)).body;
  const theCard = async (today = '2027-01-10') =>
    (await user.get(`/api/cards?today=${today}`)).body.find((c: { id: string }) => c.id === card);
  const buy = (extra: object = {}) =>
    user.post(`/api/cards/${card}/purchases`, {
      description: 'Geladeira', amountCents: 100000, date: '2027-01-10', categoryId: category, installments: 3, ...extra,
    });
  const pay = (month: string, amountCents: number, date = '2027-02-05') =>
    user.post(`/api/cards/${card}/invoices/${month}/pay`, { accountId: account, amountCents, date });

  beforeAll(async () => {
    t = await createTestApp();
    user = await signUp(t.app, 'cartao@teste.dev');
    account = (await user.post('/api/accounts', { name: 'Banco', kind: 'checking', openingCents: 500000 })).body.id;
    card = (await user.post('/api/cards', { name: 'Roxo', limitCents: 200000, closingDay: 25, dueDay: 5 })).body.id;
    category = (await user.get('/api/categories')).body.find((c: { name: string }) => c.name === 'Moradia').id;
  });
  afterAll(() => t.app.close());

  let purchase: string;

  it('divide a compra em faturas consecutivas e toma o limite inteiro', async () => {
    const res = await buy();
    expect(res.status).toBe(201);
    purchase = res.body.id;

    const amounts = await Promise.all(['2027-02', '2027-03', '2027-04', '2027-05'].map((m) => invoice(m)));
    expect(amounts.map((i) => i.totalCents)).toEqual([33334, 33333, 33333, 0]);
    expect(amounts[0]).toMatchObject({ cardName: 'Roxo', closingOn: '2027-01-25', dueOn: '2027-02-05', status: 'open', paidCents: 0 });
    expect(amounts[1].items).toMatchObject([{ description: 'Geladeira', number: 2, count: 3, date: '2027-01-10' }]);
    expect(await theCard()).toMatchObject({ usedCents: 100000, limitCents: 200000, focus: { month: '2027-02' } });
    expect(await balance()).toBe(500000);
  });

  it('a sobra desconta a fatura que vence no mês, e a parcela conta como gasto', async () => {
    const res = await user.get('/api/overview?today=2027-02-01');
    expect(res.body.invoices).toMatchObject([{ month: '2027-02', totalCents: 33334, status: 'closed' }]);
    expect(res.body.forecast).toMatchObject({ toPayCents: 33334, freeCents: 466666 });
    expect(res.body.cashflow.at(-1)).toEqual({ month: '2027-02', incomeCents: 0, expenseCents: 33334 });
    expect(res.body.spending).toEqual([{ categoryId: category, totalCents: 33334 }]);
  });

  it('pagar a fatura debita o banco sem virar gasto de novo', async () => {
    expect((await pay('2027-02', 13334)).status).toBe(200);
    expect(await invoice('2027-02', '2027-02-06')).toMatchObject({ paidCents: 13334, status: 'late' });
    expect((await pay('2027-02', 20001)).status).toBe(409);
    expect((await pay('2027-02', 20000)).status).toBe(200);
    expect(await invoice('2027-02', '2027-02-06')).toMatchObject({ paidCents: 33334, status: 'paid' });
    expect(await balance()).toBe(466666);
    expect(await theCard('2027-02-06')).toMatchObject({ usedCents: 66666, focus: { month: '2027-03' } });

    const overview = (await user.get('/api/overview?today=2027-02-06')).body;
    expect(overview.cashflow.at(-1).expenseCents).toBe(33334);
    expect(overview.forecast).toMatchObject({ availableCents: 466666, toPayCents: 0 });
    expect((await user.get('/api/transactions?month=2027-02')).body[0]).toMatchObject({
      kind: 'card_payment', description: 'Fatura Roxo', cardId: card,
    });
  });

  it('não deixa a fatura ficar paga a mais', async () => {
    expect((await user.del(`/api/purchases/${purchase}`)).status).toBe(409);
    expect((await user.post(`/api/purchases/${purchase}/move`, { direction: 1 })).status).toBe(409);
    expect((await invoice('2027-02')).totalCents).toBe(33334);
  });

  it('desfazer o pagamento devolve o dinheiro', async () => {
    expect((await user.post(`/api/cards/${card}/invoices/2027-02/unpay`)).status).toBe(200);
    expect(await balance()).toBe(500000);
    expect((await invoice('2027-02')).paidCents).toBe(0);
  });

  it('dois toques em pagar não passam do que falta', async () => {
    const results = await Promise.all([pay('2027-02', 33334), pay('2027-02', 33334)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await balance()).toBe(466666);
    await user.post(`/api/cards/${card}/invoices/2027-02/unpay`);
  });

  it('move a compra inteira de fatura e exclui com todas as parcelas', async () => {
    expect((await user.post(`/api/purchases/${purchase}/move`, { direction: 1 })).status).toBe(200);
    expect((await invoice('2027-02')).totalCents).toBe(0);
    expect((await invoice('2027-05')).totalCents).toBe(33333);
    expect((await user.del(`/api/purchases/${purchase}`)).status).toBe(204);
    expect((await invoice('2027-05')).totalCents).toBe(0);
    expect((await theCard()).usedCents).toBe(0);
  });

  it('registra compra antiga só com as parcelas que faltam', async () => {
    const res = await buy({ description: 'Celular', amountCents: 30000, date: '2026-11-10', installments: 3, paidBefore: 2 });
    expect(res.status).toBe(201);
    expect((await invoice('2027-02')).items).toMatchObject([{ description: 'Celular', number: 3, count: 3, amountCents: 10000 }]);
    expect((await theCard()).usedCents).toBe(10000);
    await user.del(`/api/purchases/${res.body.id}`);
  });

  it('recusa parcelamento impossível, data absurda e valor de outra categoria', async () => {
    expect((await buy({ installments: 49 })).status).toBe(400);
    expect((await buy({ amountCents: 2, installments: 3 })).status).toBe(400);
    expect((await buy({ paidBefore: 3 })).status).toBe(400);
    expect((await buy({ date: '9999-01-01' })).status).toBe(400);
    const income = (await user.get('/api/categories')).body.find((c: { kind: string }) => c.kind === 'income').id;
    expect((await buy({ categoryId: income })).status).toBe(400);
    expect((await pay('2027-09', 1)).status).toBe(409);
  });

  it('só exclui cartão sem compras, e exporta os dados do cartão', async () => {
    const res = await buy();
    expect((await user.del(`/api/cards/${card}`)).status).toBe(409);
    const data = (await user.get('/api/export')).body;
    expect(data.cards).toHaveLength(1);
    expect(data.purchases).toHaveLength(1);
    expect(data.installments).toHaveLength(3);
    await user.del(`/api/purchases/${res.body.id}`);
    expect((await user.del(`/api/cards/${card}`)).status).toBe(204);
  });

  it('outro usuário não vê nem altera o cartão', async () => {
    const mine = (await user.post('/api/cards', { name: 'Meu', limitCents: 100000, closingDay: 1, dueDay: 8 })).body.id;
    const bought = (await user.post(`/api/cards/${mine}/purchases`, { description: 'x', amountCents: 100, date: '2027-01-10', categoryId: null })).body.id;
    const other = await signUp(t.app, 'intruso@teste.dev');
    const otherAccount = (await other.post('/api/accounts', { name: 'B', kind: 'checking', openingCents: 1000 })).body.id;
    const otherCard = (await other.post('/api/cards', { name: 'C', limitCents: 1000, closingDay: 1, dueDay: 8 })).body.id;

    const month = (await user.get(`/api/cards?today=2027-01-10`)).body[0].focus.month;
    const attempts = [
      other.get(`/api/cards/${mine}/invoices/${month}?today=2027-01-10`),
      other.patch(`/api/cards/${mine}`, { name: 'x' }),
      other.del(`/api/cards/${mine}`),
      other.post(`/api/cards/${mine}/purchases`, { description: 'x', amountCents: 100, date: '2027-01-10', categoryId: null }),
      other.post(`/api/purchases/${bought}/move`, { direction: 1 }),
      other.del(`/api/purchases/${bought}`),
      other.post(`/api/cards/${mine}/invoices/${month}/pay`, { accountId: otherAccount, amountCents: 1, date: '2027-02-01' }),
      other.post(`/api/cards/${mine}/invoices/${month}/unpay`),
      // Pagar a própria fatura com o banco de outra pessoa.
      other.post(`/api/cards/${otherCard}/invoices/${month}/pay`, { accountId: account, amountCents: 1, date: '2027-02-01' }),
    ];
    expect((await Promise.all(attempts)).map((r) => r.status)).toEqual(Array(attempts.length).fill(404));
    expect((await other.get('/api/cards?today=2027-01-10')).body).toHaveLength(1);
  });
});
