import type { ISODate } from './calendar';
import type { Cents } from './money';

/** De quantos dias antes do vencimento o app começa a avisar. */
export const SOON_DAYS = 3;

/** Uso do limite, em porcentagem, a partir do qual o cartão pede atenção. */
export const NEAR_LIMIT_PERCENT = 80;

export type DueAlert = 'paid' | 'late' | 'soon' | 'ok';

const days = (from: ISODate, to: ISODate) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** Atrasada é grave; vencer nos próximos dias, incluindo hoje, é atenção. */
export function dueAlert({ paid, dueOn }: { paid: boolean; dueOn: ISODate }, today: ISODate): DueAlert {
  if (paid) return 'paid';
  if (dueOn < today) return 'late';
  return days(today, dueOn) <= SOON_DAYS ? 'soon' : 'ok';
}

export function limitAlert(usedCents: Cents, limitCents: Cents): 'ok' | 'near' | 'over' {
  if (usedCents > 0 && usedCents >= limitCents) return 'over';
  // Em inteiros, para não depender de arredondamento de ponto flutuante.
  return usedCents > 0 && usedCents * 100 >= limitCents * NEAR_LIMIT_PERCENT ? 'near' : 'ok';
}

/** Quantos vencimentos em aberto pedem cada tipo de selo. */
export function countAlerts(dueDates: ISODate[], today: ISODate) {
  const levels = dueDates.map((dueOn) => dueAlert({ paid: false, dueOn }, today));
  return { late: levels.filter((l) => l === 'late').length, soon: levels.filter((l) => l === 'soon').length };
}
