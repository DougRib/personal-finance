import type { Invoice } from '@mywallet/contracts';
import { addDays, countAlerts, monthOf, SOON_DAYS, todayISO } from '@mywallet/domain';
import { useCards, useOccurrences, useOverview } from '../../lib/queries';

/** Quantas contas e faturas em aberto estão atrasadas ou vencendo. Alimenta os selos. */
export function useAlerts() {
  const today = todayISO();
  const month = monthOf(today);
  const horizon = monthOf(addDays(today, SOON_DAYS));
  const overview = useOverview().data;
  const cards = useCards().data ?? [];
  // No fim do mês, o que vence nos primeiros dias do próximo também precisa aparecer.
  const next = useOccurrences(horizon, horizon !== month).data;

  const bills = [...(overview?.occurrences ?? []), ...(horizon !== month ? (next ?? []) : [])]
    .filter((o) => o.direction === 'pay' && !o.paidOn)
    .map((o) => o.dueOn);
  const invoices = new Map<string, Invoice>(
    [...(overview?.invoices ?? []), ...cards.map((c) => c.focus)].map((i) => [`${i.cardId}-${i.month}`, i]),
  );
  const openInvoices = [...invoices.values()].filter((i) => i.totalCents > i.paidCents).map((i) => i.dueOn);

  return { bills: countAlerts(bills, today), invoices: countAlerts(openInvoices, today) };
}
