import type { Invoice } from '@mywallet/contracts';
import { dueAlert, formatBRL, formatDateBR, todayISO } from '@mywallet/domain';
import type { BadgeTone } from '../../ui/Badge';

export function invoiceBadge(i: Invoice): { label: string; tone: BadgeTone } {
  const day = (date: string) => formatDateBR(date).slice(0, 5);
  const partial = i.paidCents && i.paidCents < i.totalCents ? `. Faltam ${formatBRL(i.totalCents - i.paidCents)}` : '';
  const soon = dueAlert({ paid: false, dueOn: i.dueOn }, todayISO()) === 'soon';
  const tone = soon ? 'warning' : 'neutral';

  switch (i.status) {
    case 'paid':
      return { label: 'Paga', tone: 'success' };
    case 'late':
      return { label: `Atrasada, venceu em ${day(i.dueOn)}${partial}`, tone: 'danger' };
    case 'closed':
      return { label: `Fechada, vence em ${day(i.dueOn)}${partial}`, tone };
    case 'empty':
      return { label: 'Sem compras', tone: 'neutral' };
    default:
      return { label: `Aberta, fecha em ${day(i.closingOn)} e vence em ${day(i.dueOn)}${partial}`, tone };
  }
}
