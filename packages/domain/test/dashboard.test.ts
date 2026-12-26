import { describe, expect, it } from 'vitest';
import { balanceHistory, committedByMonth } from '../src';

describe('saldo mês a mês', () => {
  it('volta do saldo atual descontando o que aconteceu depois de cada mês', () => {
    const transactions = [
      { date: '2027-01-05', amountCents: 500 },
      { date: '2027-02-10', amountCents: -200 },
      { date: '2027-03-01', amountCents: 1000 },
      // Lançamento com data futura já está no saldo atual e não pertence aos meses mostrados.
      { date: '2027-05-01', amountCents: -50 },
    ];
    expect(balanceHistory(10000, transactions, ['2027-01', '2027-02', '2027-03'])).toEqual([
      { month: '2027-01', balanceCents: 9250 },
      { month: '2027-02', balanceCents: 9050 },
      { month: '2027-03', balanceCents: 10050 },
    ]);
  });
});

describe('comprometido nos próximos meses', () => {
  const bill = (extra: object) => ({
    direction: 'pay' as const, recurrence: 'monthly' as const, startMonth: '2027-01', endMonth: null, amountCents: 100, ...extra,
  });

  it('soma contas previstas e parcelas, sem contar o que se recebe', () => {
    const bills = [
      bill({}),
      bill({ amountCents: 40, endMonth: '2027-02' }),
      bill({ amountCents: 7, recurrence: 'once', startMonth: '2027-03' }),
      bill({ amountCents: 999, direction: 'receive' }),
    ];
    const installments = [
      { invoiceMonth: '2027-02', amountCents: 30 },
      { invoiceMonth: '2027-02', amountCents: 5 },
      { invoiceMonth: '2027-04', amountCents: 8 },
    ];
    expect(committedByMonth(bills, installments, ['2027-02', '2027-03'])).toEqual([
      { month: '2027-02', billsCents: 140, cardCents: 35 },
      { month: '2027-03', billsCents: 107, cardCents: 0 },
    ]);
  });
});
