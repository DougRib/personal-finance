import type { Occurrence } from '@mywallet/contracts';
import { dueAlert, formatDateBR, todayISO } from '@mywallet/domain';
import type { BadgeTone } from '../../ui/Badge';

/** O selo da conta: paga, atrasada (vermelho), vencendo (amarelo) ou só a data. */
export function statusBadge(o: Occurrence): { label: string; tone: BadgeTone } {
  const receive = o.direction === 'receive';
  const short = (date: string) => formatDateBR(date).slice(0, 5);
  const today = todayISO();
  const due = `${receive ? 'Esperada em' : 'Vence em'} ${short(o.dueOn)}`;

  switch (dueAlert({ paid: o.paidOn !== null, dueOn: o.dueOn }, today)) {
    case 'paid':
      return { label: `${receive ? 'Recebida' : 'Paga'} em ${short(o.paidOn!)}`, tone: 'success' };
    case 'late':
      return { label: `Atrasada, ${receive ? 'esperada' : 'venceu'} em ${short(o.dueOn)}`, tone: 'danger' };
    case 'soon':
      return { label: o.dueOn === today ? (receive ? 'Esperada para hoje' : 'Vence hoje') : due, tone: 'warning' };
    default:
      return { label: due, tone: 'neutral' };
  }
}
