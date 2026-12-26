import type { Overview, Account } from '@mywallet/contracts';
import { formatBRL, monthName, sumCents } from '@mywallet/domain';
import type { IconName } from '../../ui/Icon';
import { StatCard, StatRow } from '../../ui/StatCard';
import type { Tone } from '../../ui/Txt';

interface Stat {
  label: string;
  cents: number;
  note: string;
  icon: IconName;
  tone: Tone;
}

/** Os quatro números que ajudam a ler o mês. */
export function StatTiles({ data, accounts }: { data: Overview; accounts: Account[] }) {
  const [previous, current] = data.cashflow.slice(-2);
  const compare = (now: number, before: number) => {
    if (!before) return `Sem comparação com ${monthName(previous!.month)}`;
    const change = Math.round(((now - before) / before) * 100);
    if (change === 0) return `Igual a ${monthName(previous!.month)}`;
    return `${Math.abs(change)}% ${change > 0 ? 'a mais' : 'a menos'} que ${monthName(previous!.month)}`;
  };
  const openInvoices = data.invoices.filter((i) => i.status !== 'paid');
  const stats: Stat[] = [
    { label: 'Entradas do mês', cents: current!.incomeCents, note: compare(current!.incomeCents, previous!.incomeCents), icon: 'arrow-down-circle', tone: 'paid' },
    { label: 'Saídas do mês', cents: current!.expenseCents, note: compare(current!.expenseCents, previous!.expenseCents), icon: 'arrow-up-circle', tone: 'late' },
    {
      label: 'Faturas em aberto',
      cents: sumCents(openInvoices.map((i) => i.totalCents - i.paidCents)),
      note: openInvoices.length === 0 ? 'Nenhuma' : openInvoices.length === 1 ? '1 fatura' : `${openInvoices.length} faturas`,
      icon: 'card',
      tone: 'accent',
    },
    {
      label: 'Guardado em reserva',
      cents: sumCents(accounts.filter((a) => a.isReserve).map((a) => a.balanceCents)),
      note: 'Fora da sobra',
      icon: 'shield-checkmark',
      tone: 'accent',
    },
  ];

  return (
    <StatRow>
      {stats.map((stat) => (
        <StatCard key={stat.label} label={stat.label} value={formatBRL(stat.cents)} note={stat.note} icon={stat.icon} tone={stat.tone} />
      ))}
    </StatRow>
  );
}
