import { monthsBetween, type ISODate, type Month } from './calendar';

export type Recurrence = 'once' | 'monthly';
export type BillDirection = 'pay' | 'receive';
export type OccurrenceStatus = 'paid' | 'late' | 'today' | 'open';

export interface RecurrenceWindow {
  recurrence: Recurrence;
  startMonth: Month;
  endMonth: Month | null;
}

/** Meses em que a conta deve existir, até `upTo`. */
export function occurrenceMonths({ recurrence, startMonth, endMonth }: RecurrenceWindow, upTo: Month): Month[] {
  if (recurrence === 'once') return startMonth <= upTo ? [startMonth] : [];
  return monthsBetween(startMonth, endMonth && endMonth < upTo ? endMonth : upTo);
}

export function occurrenceStatus(
  { paid, dueOn }: { paid: boolean; dueOn: ISODate },
  today: ISODate,
): OccurrenceStatus {
  if (paid) return 'paid';
  if (dueOn < today) return 'late';
  return dueOn === today ? 'today' : 'open';
}
