import type { Category, Overview } from '@mywallet/contracts';
import { formatBRL, sumCents } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Tap } from '../../ui/Tap';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { ChartCard } from './ChartCard';

const SIZE = 156;
const STROKE = 22;
const R = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * R;

/** Para onde foi o dinheiro do mês: rosca com as cinco maiores categorias e o resto junto. */
export function SpendingChart({ spending, categories }: { spending: Overview['spending']; categories: Category[] }) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<number | null>(null);
  const total = sumCents(spending.map((s) => s.totalCents));
  const top = spending.slice(0, colors.series.length).map((s, index) => ({
    key: s.categoryId ?? 'none',
    label: categories.find((c) => c.id === s.categoryId)?.name ?? 'Sem categoria',
    cents: s.totalCents,
    color: colors.series[index]!,
  }));
  const rest = sumCents(spending.slice(colors.series.length).map((s) => s.totalCents));
  const slices = rest ? [...top, { key: 'rest', label: 'Demais categorias', cents: rest, color: colors.rest }] : top;
  const active = selected === null ? null : slices[selected];
  let start = 0;

  return (
    <ChartCard title="Para onde foi este mês">
      {total === 0 ? (
        <Txt tone="muted">Nenhum gasto neste mês.</Txt>
      ) : (
        <View style={styles.body}>
          <View style={styles.donut}>
            <Svg width={SIZE} height={SIZE} style={styles.turn}>
              {slices.map((slice, index) => {
                const size = (slice.cents / total) * LENGTH;
                const gap = slices.length > 1 ? 2 : 0;
                const offset = start;
                start += size;
                return (
                  <Circle
                    key={slice.key}
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={selected === index ? STROKE : STROKE - 4}
                    strokeDasharray={`${Math.max(1, size - gap)} ${LENGTH}`}
                    strokeDashoffset={-offset}
                    onPress={() => setSelected(index)}
                  />
                );
              })}
            </Svg>
            <View style={styles.center} pointerEvents="none">
              <Txt variant="caption" tone="muted" numberOfLines={1}>{active?.label ?? 'Total'}</Txt>
              <Txt variant="strong">{formatBRL(active?.cents ?? total)}</Txt>
            </View>
          </View>
          <View style={styles.legend}>
            {slices.map((slice, index) => (
              <Tap
                key={slice.key}
                accessibilityRole="button"
                effect="glow"
                onPress={() => setSelected(index)}
                onHoverIn={() => setSelected(index)}
                onHoverOut={() => setSelected(null)}
                style={styles.row}
              >
                <View style={[styles.swatch, { backgroundColor: slice.color }]} />
                <Txt variant="caption" numberOfLines={1} style={styles.name}>{slice.label}</Txt>
                <Txt variant="caption" tone="muted">{`${Math.round((slice.cents / total) * 100)}%`}</Txt>
                <Txt variant="caption">{formatBRL(slice.cents)}</Txt>
              </Tap>
            ))}
          </View>
        </View>
      )}
    </ChartCard>
  );
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.lg },
  donut: { width: SIZE, height: SIZE },
  turn: { transform: [{ rotate: '-90deg' }] },
  center: { position: 'absolute', top: 0, bottom: 0, left: STROKE, right: STROKE, alignItems: 'center', justifyContent: 'center' },
  legend: { flexGrow: 1, flexBasis: 180, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 30, paddingHorizontal: space.sm, borderRadius: radius.sm },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  name: { flex: 1 },
});
