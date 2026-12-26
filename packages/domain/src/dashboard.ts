import type { BillDirection, RecurrenceWindow } from './bills';
import { monthOf, type ISODate, type Month } from './calendar';
import { sumCents, type Cents } from './money';

/** Saldo no fim de cada mês: o atual menos o que aconteceu depois dele. */
export function balanceHistory(
  currentCents: Cents,
  transactions: readonly { date: ISODate; amountCents: Cents }[],
  months: readonly Month[],
) {
  return months.map((month) => ({
    month,
    balanceCents: currentCents - sumCents(transactions.filter((t) => monthOf(t.date) > month).map((t) => t.amountCents)),
  }));
}

/** O que já está prometido em cada mês: contas previstas e parcelas do cartão. */
export function committedByMonth(
  bills: readonly (RecurrenceWindow & { direction: BillDirection; amountCents: Cents })[],
  installments: readonly { invoiceMonth: Month; amountCents: Cents }[],
  months: readonly Month[],
) {
  const happensIn = (b: RecurrenceWindow, month: Month) =>
    b.recurrence === 'once'
      ? b.startMonth === month
      : b.startMonth <= month && (!b.endMonth || month <= b.endMonth);
  return months.map((month) => ({
    month,
    billsCents: sumCents(bills.filter((b) => b.direction === 'pay' && happensIn(b, month)).map((b) => b.amountCents)),
    cardCents: sumCents(installments.filter((i) => i.invoiceMonth === month).map((i) => i.amountCents)),
  }));
}
