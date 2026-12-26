import { formatBRL, monthName, type Cents, type Month } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tap } from '../../ui/Tap';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { smooth } from '../../ui/web';
import { LegendKey } from './ChartCard';

const HEIGHT = 128;

interface Series {
  label: string;
  color: string;
}

/**
 * Barras por mês, lado a lado ou empilhadas. Passar o cursor (ou tocar) num mês mostra os valores.
 */
export function MonthBars({ data, series, stacked = false, initial }: {
  data: { month: Month; values: Cents[] }[];
  series: Series[];
  stacked?: boolean;
  initial: number;
}) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState(initial);
  const current = data[selected] ?? data[0]!;
  const max = Math.max(1, ...data.map((d) => (stacked ? d.values.reduce((a, b) => a + b, 0) : Math.max(...d.values))));
  const summary = (d: (typeof data)[number]) =>
    series.map((s, i) => `${s.label.toLowerCase()} ${formatBRL(d.values[i]!)}`).join(', ');

  return (
    <View style={styles.wrap}>
      <View style={styles.legend}>
        {series.map((s) => (
          <LegendKey key={s.label} label={s.label} color={s.color} />
        ))}
      </View>
      <View>
        {[0, 0.5, 1].map((at) => (
          <View key={at} style={[styles.grid, { top: space.xs + HEIGHT * at, backgroundColor: colors.line }]} />
        ))}
        <View style={styles.months}>
          {data.map((d, index) => (
            <Tap
              key={d.month}
              accessibilityRole="button"
              accessibilityLabel={`${monthName(d.month)}: ${summary(d)}`}
              effect="glow"
              onPress={() => setSelected(index)}
              onHoverIn={() => setSelected(index)}
              style={[styles.month, index === selected && { backgroundColor: colors.wash }]}
            >
              <View style={[styles.plot, stacked ? styles.stack : styles.pair]}>
                {d.values.map((value, i) => (
                  <View
                    key={i}
                    style={[
                      styles.bar,
                      smooth,
                      stacked && styles.wide,
                      { height: value ? Math.max(3, (value / max) * HEIGHT) : 0, backgroundColor: series[i]!.color },
                    ]}
                  />
                ))}
              </View>
              <Txt variant="caption" tone={index === selected ? 'ink' : 'muted'}>{monthName(d.month).slice(0, 3)}</Txt>
            </Tap>
          ))}
        </View>
      </View>
      <Txt variant="caption" tone="muted">{`${monthName(current.month)}: ${summary(current)}`}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  grid: { position: 'absolute', left: 0, right: 0, height: 1 },
  months: { flexDirection: 'row', gap: space.xs },
  month: { flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.xs, borderRadius: radius.sm },
  plot: { height: HEIGHT, justifyContent: 'flex-end' },
  pair: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  // Empilhado de baixo para cima, com um vão de 2px entre os pedaços.
  stack: { flexDirection: 'column-reverse', justifyContent: 'flex-start', gap: 2 },
  bar: { width: 11, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  wide: { width: 22 },
});
