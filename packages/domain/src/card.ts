import { addMonths, dueDateIn, monthOf, type ISODate, type Month } from './calendar';
import { assertCents, type Cents } from './money';

export interface CardCycle {
  closingDay: number;
  dueDay: number;
}

/** 'empty' é a fatura que fechou sem nenhuma compra. */
export type InvoiceStatus = 'empty' | 'open' | 'closed' | 'late' | 'paid';

/** A fatura vence no mesmo mês em que fecha ou no seguinte. */
const dueOffset = ({ closingDay, dueDay }: CardCycle) => (dueDay > closingDay ? 0 : 1);

/** Uma fatura é identificada pelo mês em que vence. No dia do fechamento a compra já é da próxima. */
export function invoiceMonthFor(date: ISODate, cycle: CardCycle): Month {
  const month = monthOf(date);
  const closingMonth = date < dueDateIn(month, cycle.closingDay) ? month : addMonths(month, 1);
  return addMonths(closingMonth, dueOffset(cycle));
}

export function invoiceDates(month: Month, cycle: CardCycle): { closingOn: ISODate; dueOn: ISODate } {
  return {
    closingOn: dueDateIn(addMonths(month, -dueOffset(cycle)), cycle.closingDay),
    dueOn: dueDateIn(month, cycle.dueDay),
  };
}

/** Divide o total em parcelas que somam exatamente o total; a sobra vai nas primeiras. */
export function splitInstallments(totalCents: Cents, count: number): Cents[] {
  assertCents(totalCents);
  if (!Number.isInteger(count) || count < 1 || totalCents < count) throw new RangeError('Parcelamento inválido');
  const base = Math.floor(totalCents / count);
  const extra = totalCents % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

/** As parcelas a lançar, cada uma na sua fatura. `paidBefore` pula as quitadas antes de usar o app. */
export function planInstallments(
  purchase: { totalCents: Cents; count: number; paidBefore: number; date: ISODate },
  cycle: CardCycle,
): { number: number; invoiceMonth: Month; amountCents: Cents }[] {
  const { totalCents, count, paidBefore, date } = purchase;
  if (paidBefore < 0 || paidBefore >= count) throw new RangeError('Parcelas pagas inválidas');
  const first = invoiceMonthFor(date, cycle);
  return splitInstallments(totalCents, count)
    .map((amountCents, i) => ({ number: i + 1, invoiceMonth: addMonths(first, i), amountCents }))
    .slice(paidBefore);
}

export function invoiceStatus(
  { month, totalCents, paidCents }: { month: Month; totalCents: Cents; paidCents: Cents },
  cycle: CardCycle,
  today: ISODate,
): InvoiceStatus {
  const { closingOn, dueOn } = invoiceDates(month, cycle);
  if (totalCents === 0) return today < closingOn ? 'open' : 'empty';
  if (paidCents >= totalCents) return 'paid';
  if (today > dueOn) return 'late';
  return today >= closingOn ? 'closed' : 'open';
}
