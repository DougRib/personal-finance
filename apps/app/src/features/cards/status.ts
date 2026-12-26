import type { Invoice } from '@mywallet/contracts';
import { formatBRL, formatDateBR } from '@mywallet/domain';

export function invoiceText(i: Invoice): { text: string; tone: 'muted' | 'paid' | 'late' } {
  const day = (date: string) => formatDateBR(date).slice(0, 5);
  const partial = i.paidCents && i.paidCents < i.totalCents ? `. Faltam ${formatBRL(i.totalCents - i.paidCents)}` : '';
  switch (i.status) {
    case 'paid':
      return { text: 'Paga', tone: 'paid' };
    case 'late':
      return { text: `Atrasada, venceu em ${day(i.dueOn)}${partial}`, tone: 'late' };
    case 'closed':
      return { text: `Fechada, vence em ${day(i.dueOn)}${partial}`, tone: 'muted' };
    case 'empty':
      return { text: 'Sem compras', tone: 'muted' };
    default:
      return { text: `Aberta, fecha em ${day(i.closingOn)} e vence em ${day(i.dueOn)}${partial}`, tone: 'muted' };
  }
}
