import { describe, expect, it } from 'vitest';
import {
  balanceOf,
  cashflowByMonth,
  monthForecast,
  occurrenceMonths,
  occurrenceStatus,
  signedAmount,
  spendingByCategory,
} from '../src';

describe('contas', () => {
  it('gera um mês por vez para conta mensal, até o fim', () => {
    const rule = { recurrence: 'monthly' as const, startMonth: '2027-03', endMonth: null };
    expect(occurrenceMonths(rule, '2027-06')).toEqual(['2027-03', '2027-04', '2027-05', '2027-06']);
    expect(occurrenceMonths({ ...rule, endMonth: '2027-04' }, '2027-06')).toEqual(['2027-03', '2027-04']);
    expect(occurrenceMonths(rule, '2027-02')).toEqual([]);
  });
  it('gera uma única vez para conta avulsa', () => {
    const rule = { recurrence: 'once' as const, startMonth: '2027-03', endMonth: null };
    expect(occurrenceMonths(rule, '2027-06')).toEqual(['2027-03']);
    expect(occurrenceMonths(rule, '2027-02')).toEqual([]);
  });
  it('calcula a situação', () => {
    expect(occurrenceStatus({ paid: true, dueOn: '2027-01-01' }, '2027-02-01')).toBe('paid');
    expect(occurrenceStatus({ paid: false, dueOn: '2027-01-01' }, '2027-01-02')).toBe('late');
    expect(occurrenceStatus({ paid: false, dueOn: '2027-01-02' }, '2027-01-02')).toBe('today');
    expect(occurrenceStatus({ paid: false, dueOn: '2027-01-03' }, '2027-01-02')).toBe('open');
  });
});

describe('lançamentos', () => {
  it('aplica o sinal pelo tipo', () => {
    expect(signedAmount('expense', 100)).toBe(-100);
    expect(signedAmount('transfer_out', 100)).toBe(-100);
    expect(signedAmount('income', 100)).toBe(100);
    expect(signedAmount('transfer_in', 100)).toBe(100);
    expect(signedAmount('adjustment', -100)).toBe(-100);
  });
  it('recusa valor fracionado', () => {
    expect(() => signedAmount('income', 1.5)).toThrow();
  });
  it('soma o saldo', () => {
    expect(balanceOf(1000, [{ amountCents: -300 }, { amountCents: 50 }])).toBe(750);
  });
});

describe('painel', () => {
  const txs = [
    { kind: 'income' as const, amountCents: 500000, occurredOn: '2027-01-05', categoryId: null },
    { kind: 'expense' as const, amountCents: -20000, occurredOn: '2027-01-06', categoryId: 'mercado' },
    { kind: 'expense' as const, amountCents: -5000, occurredOn: '2027-01-07', categoryId: 'lazer' },
    { kind: 'expense' as const, amountCents: -1000, occurredOn: '2027-02-01', categoryId: 'lazer' },
    { kind: 'transfer_out' as const, amountCents: -9999, occurredOn: '2027-01-08', categoryId: null },
    { kind: 'adjustment' as const, amountCents: 7777, occurredOn: '2027-01-08', categoryId: null },
  ];
  it('ignora transferências e ajustes no fluxo de caixa', () => {
    expect(cashflowByMonth(txs, ['2027-01', '2027-02'])).toEqual([
      { month: '2027-01', incomeCents: 500000, expenseCents: 25000 },
      { month: '2027-02', incomeCents: 0, expenseCents: 1000 },
    ]);
  });
  it('agrupa gastos por categoria, do maior para o menor', () => {
    expect(spendingByCategory(txs, '2027-01')).toEqual([
      { categoryId: 'mercado', totalCents: 20000 },
      { categoryId: 'lazer', totalCents: 5000 },
    ]);
  });
  it('calcula a sobra sem contar reserva nem o que já foi pago', () => {
    expect(
      monthForecast({
        accounts: [
          { balanceCents: 100000, isReserve: false },
          { balanceCents: 900000, isReserve: true },
        ],
        occurrences: [
          { direction: 'pay', amountCents: 30000, paid: false },
          { direction: 'pay', amountCents: 11111, paid: true },
          { direction: 'receive', amountCents: 5000, paid: false },
        ],
      }),
    ).toEqual({ availableCents: 100000, toReceiveCents: 5000, toPayCents: 30000, freeCents: 75000 });
  });
});
