import type { Overview } from '@mywallet/contracts';
import { formatBRL, sumCents } from '@mywallet/domain';
import { useTheme } from '../../ui/theme';
import { ChartCard } from './ChartCard';
import { MonthBars } from './MonthBars';

/** Quanto dos próximos meses já tem destino: contas que se repetem e parcelas do cartão. */
export function CommittedChart({ months }: { months: Overview['committed'] }) {
  const { colors } = useTheme();
  const total = sumCents(months.map((m) => m.billsCents + m.cardCents));
  return (
    <ChartCard title="Já comprometido" subtitle={`${formatBRL(total)} nos próximos seis meses`}>
      <MonthBars
        data={months.map((m) => ({ month: m.month, values: [m.billsCents, m.cardCents] }))}
        series={[{ label: 'Contas', color: colors.series[0]! }, { label: 'Cartão', color: colors.series[1]! }]}
        stacked
        initial={0}
      />
    </ChartCard>
  );
}
