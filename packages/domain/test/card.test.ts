import { describe, expect, it } from 'vitest';
import {
  addMonths, dueDateIn, invoiceDates, invoiceMonthFor, invoiceStatus, planInstallments, signedAmount,
  splitInstallments,
} from '../src';

const cycle = { closingDay: 25, dueDay: 5 };

describe('ciclo do cartão', () => {
  it('manda a compra para a fatura que ainda não fechou', () => {
    expect(invoiceMonthFor('2027-01-10', cycle)).toBe('2027-02');
    expect(invoiceMonthFor('2027-01-24', cycle)).toBe('2027-02');
    // No dia do fechamento já é a seguinte.
    expect(invoiceMonthFor('2027-01-25', cycle)).toBe('2027-03');
    expect(invoiceMonthFor('2027-12-28', cycle)).toBe('2028-02');
  });

  it('vence no mesmo mês quando o vencimento vem depois do fechamento', () => {
    expect(invoiceMonthFor('2027-01-02', { closingDay: 3, dueDay: 10 })).toBe('2027-01');
    expect(invoiceMonthFor('2027-01-03', { closingDay: 3, dueDay: 10 })).toBe('2027-02');
    expect(invoiceDates('2027-02', { closingDay: 3, dueDay: 10 })).toEqual({ closingOn: '2027-02-03', dueOn: '2027-02-10' });
  });

  it('dá as datas de fechamento e vencimento da fatura', () => {
    expect(invoiceDates('2027-02', cycle)).toEqual({ closingOn: '2027-01-25', dueOn: '2027-02-05' });
    expect(invoiceDates('2027-03', { closingDay: 31, dueDay: 7 })).toEqual({ closingOn: '2027-02-28', dueOn: '2027-03-07' });
  });

  it('em qualquer dia de dois anos, a fatura é a primeira que fecha depois da compra', () => {
    const cycles = [cycle, { closingDay: 31, dueDay: 7 }, { closingDay: 28, dueDay: 31 }, { closingDay: 1, dueDay: 8 }, { closingDay: 10, dueDay: 10 }];
    for (const c of cycles) {
      for (let month = '2027-01'; month <= '2028-12'; month = addMonths(month, 1)) {
        for (let day = 1; day <= Number(dueDateIn(month, 31).slice(8)); day++) {
          const date = dueDateIn(month, day);
          const invoice = invoiceMonthFor(date, c);
          expect(invoiceDates(invoice, c).closingOn > date).toBe(true);
          expect(invoiceDates(addMonths(invoice, -1), c).closingOn <= date).toBe(true);
        }
      }
    }
  });
});

describe('parcelas', () => {
  it('somam o total ao centavo, com a sobra nas primeiras', () => {
    expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitInstallments(7, 7)).toEqual(Array(7).fill(1));
    expect(splitInstallments(9999, 1)).toEqual([9999]);
    expect(() => splitInstallments(2, 3)).toThrow();
  });

  it('caem em meses consecutivos, mesmo comprando dia 31', () => {
    const plan = planInstallments({ totalCents: 30000, count: 6, paidBefore: 0, date: '2027-01-31' }, { closingDay: 31, dueDay: 10 });
    expect(plan.map((p) => p.invoiceMonth)).toEqual(['2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08']);
    expect(plan.map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('compra antiga só cria o que falta, nos meses em que cairia', () => {
    const plan = planInstallments({ totalCents: 10000, count: 3, paidBefore: 1, date: '2027-01-10' }, cycle);
    expect(plan).toEqual([
      { number: 2, invoiceMonth: '2027-03', amountCents: 3333 },
      { number: 3, invoiceMonth: '2027-04', amountCents: 3333 },
    ]);
    expect(() => planInstallments({ totalCents: 10000, count: 3, paidBefore: 3, date: '2027-01-10' }, cycle)).toThrow();
  });
});

describe('situação da fatura', () => {
  // Fecha em 25/01 e vence em 05/02.
  const status = (today: string, totalCents = 100, paidCents = 0) =>
    invoiceStatus({ month: '2027-02', totalCents, paidCents }, cycle, today);

  it('passa de aberta a fechada e a atrasada com o tempo', () => {
    expect(status('2027-01-24')).toBe('open');
    expect(status('2027-01-25')).toBe('closed');
    expect(status('2027-02-05')).toBe('closed');
    expect(status('2027-02-06')).toBe('late');
  });

  it('é paga quando o pagamento cobre o total, e vazia quando fechou sem compras', () => {
    expect(status('2027-03-01', 100, 100)).toBe('paid');
    expect(status('2027-03-01', 100, 99)).toBe('late');
    expect(status('2027-01-10', 0)).toBe('open');
    expect(status('2027-03-01', 0)).toBe('empty');
  });

  it('pagamento de fatura sai do banco', () => {
    expect(signedAmount('card_payment', 500)).toBe(-500);
  });
});
