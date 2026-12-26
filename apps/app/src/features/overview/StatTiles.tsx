import type { Overview, Account } from '@mywallet/contracts';
import { formatBRL, monthName, sumCents } from '@mywallet/domain';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Glass } from '../../ui/Glass';
import { Icon, type IconName } from '../../ui/Icon';
import { space } from '../../ui/theme';
import { Txt, type Tone } from '../../ui/Txt';

interface Stat {
  label: string;
  cents: number;
  note: string;
  icon: IconName;
  tone: Tone;
}

/** Os quatro números que ajudam a ler o mês. */
export function StatTiles({ data, accounts }: { data: Overview; accounts: Account[] }) {
  // No celular cabem dois por linha, com o valor um pouco menor.
  const narrow = useWindowDimensions().width < 500;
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
    <View style={styles.row}>
      {stats.map((stat) => (
        <Glass key={stat.label} style={[styles.tile, narrow && styles.small]}>
          <View style={styles.head}>
            <Icon name={stat.icon} size={18} tone={stat.tone} />
            <Txt variant="caption" tone="muted" numberOfLines={2} style={styles.label}>{stat.label}</Txt>
          </View>
          <Txt variant="title" style={narrow && styles.value}>{formatBRL(stat.cents)}</Txt>
          <Txt variant="caption" tone="muted">{stat.note}</Txt>
        </Glass>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: { flexGrow: 1, flexBasis: 190, padding: space.lg, gap: space.xs },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flexShrink: 1 },
  small: { flexBasis: 140, padding: space.md },
  value: { fontSize: 20, lineHeight: 26 },
});
