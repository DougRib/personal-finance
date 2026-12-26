import type { Overview } from '@mywallet/contracts';
import { formatBRL, monthName } from '@mywallet/domain';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

const HEIGHT = 120;

export function CashflowChart({ months }: { months: Overview['cashflow'] }) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState(months.length - 1);
  const max = Math.max(1, ...months.flatMap((m) => [m.incomeCents, m.expenseCents]));
  const current = months[selected]!;
  const bar = (value: number, color: string) => (
    <View style={[styles.bar, { height: value ? Math.max(2, (value / max) * HEIGHT) : 0, backgroundColor: color }]} />
  );
  const key = (label: string, color: string) => (
    <View style={styles.key}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Txt variant="caption" tone="muted">{label}</Txt>
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Txt variant="heading">Entradas e saídas</Txt>
      <View style={styles.legend}>
        {key('Entradas', colors.chartIn)}
        {key('Saídas', colors.chartOut)}
      </View>
      <View style={styles.months}>
        {months.map((m, index) => (
          <Pressable
            key={m.month}
            accessibilityRole="button"
            accessibilityLabel={`${monthName(m.month)}: entradas ${formatBRL(m.incomeCents)}, saídas ${formatBRL(m.expenseCents)}`}
            onPress={() => setSelected(index)}
            style={[styles.month, index === selected && { backgroundColor: colors.wash }]}
          >
            <View style={styles.pair}>
              {bar(m.incomeCents, colors.chartIn)}
              {bar(m.expenseCents, colors.chartOut)}
            </View>
            <Txt variant="caption" tone="muted">{monthName(m.month).slice(0, 3)}</Txt>
          </Pressable>
        ))}
      </View>
      <Txt variant="caption">{`${monthName(current.month)}: entrou ${formatBRL(current.incomeCents)}, saiu ${formatBRL(current.expenseCents)}`}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, padding: space.lg, gap: space.md, flexGrow: 1, flexBasis: 300 },
  legend: { flexDirection: 'row', gap: space.lg },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  months: { flexDirection: 'row', gap: space.xs },
  month: { flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.xs, borderRadius: radius.sm },
  pair: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 12, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
