import type { Overview } from '@mywallet/contracts';
import { useTheme } from '../../ui/theme';
import { ChartCard } from './ChartCard';
import { MonthBars } from './MonthBars';

export function CashflowChart({ months }: { months: Overview['cashflow'] }) {
  const { colors } = useTheme();
  return (
    <ChartCard title="Entradas e saídas" subtitle="Últimos seis meses">
      <MonthBars
        data={months.map((m) => ({ month: m.month, values: [m.incomeCents, m.expenseCents] }))}
        series={[{ label: 'Entradas', color: colors.chartIn }, { label: 'Saídas', color: colors.chartOut }]}
        initial={months.length - 1}
      />
    </ChartCard>
  );
}
