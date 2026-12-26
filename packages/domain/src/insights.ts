import type { BillDirection } from './bills';
import { monthOf, type ISODate, type Month } from './calendar';
import type { TransactionKind } from './ledger';
import { sumCents, type Cents } from './money';

interface FlowTransaction {
  kind: TransactionKind;
  amountCents: Cents;
  occurredOn: ISODate;
  categoryId: string | null;
}

export interface MonthForecast {
  availableCents: Cents;
  toReceiveCents: Cents;
  toPayCents: Cents;
  freeCents: Cents;
}

/** Sobra: dinheiro disponível (sem reserva) + a receber - a pagar. */
export function monthForecast(input: {
  accounts: readonly { balanceCents: Cents; isReserve: boolean }[];
  occurrences: readonly { direction: BillDirection; amountCents: Cents; paid: boolean }[];
}): MonthForecast {
  const availableCents = sumCents(input.accounts.filter((a) => !a.isReserve).map((a) => a.balanceCents));
  const open = (direction: BillDirection) =>
    sumCents(input.occurrences.filter((o) => !o.paid && o.direction === direction).map((o) => o.amountCents));
  const toReceiveCents = open('receive');
  const toPayCents = open('pay');
  return { availableCents, toReceiveCents, toPayCents, freeCents: availableCents + toReceiveCents - toPayCents };
}

/** Transferências e ajustes não são ganho nem gasto. */
export function cashflowByMonth(transactions: readonly FlowTransaction[], months: readonly Month[]) {
  return months.map((month) => {
    const inMonth = transactions.filter((t) => monthOf(t.occurredOn) === month);
    const total = (kind: TransactionKind) =>
      sumCents(inMonth.filter((t) => t.kind === kind).map((t) => Math.abs(t.amountCents)));
    return { month, incomeCents: total('income'), expenseCents: total('expense') };
  });
}

export function spendingByCategory(transactions: readonly FlowTransaction[], month: Month) {
  const totals = new Map<string | null, Cents>();
  for (const t of transactions) {
    if (t.kind !== 'expense' || monthOf(t.occurredOn) !== month) continue;
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + Math.abs(t.amountCents));
  }
  return [...totals]
    .map(([categoryId, totalCents]) => ({ categoryId, totalCents }))
    .sort((a, b) => b.totalCents - a.totalCents);
}
