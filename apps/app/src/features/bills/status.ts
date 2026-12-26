import type { Occurrence } from '@mywallet/contracts';
import { formatDateBR, occurrenceStatus, todayISO } from '@mywallet/domain';

export const statusOf = (o: Occurrence) => occurrenceStatus({ paid: o.paidOn !== null, dueOn: o.dueOn }, todayISO());

export function statusText(o: Occurrence): { text: string; tone: 'muted' | 'paid' | 'late' } {
  const receive = o.direction === 'receive';
  const due = formatDateBR(o.dueOn).slice(0, 5);
  switch (statusOf(o)) {
    case 'paid':
      return { text: `${receive ? 'Recebida' : 'Paga'} em ${formatDateBR(o.paidOn!).slice(0, 5)}`, tone: 'paid' };
    case 'late':
      return { text: `Atrasada, ${receive ? 'esperada' : 'venceu'} em ${due}`, tone: 'late' };
    case 'today':
      return { text: receive ? 'Esperada para hoje' : 'Vence hoje', tone: 'muted' };
    default:
      return { text: `${receive ? 'Esperada em' : 'Vence em'} ${due}`, tone: 'muted' };
  }
}
