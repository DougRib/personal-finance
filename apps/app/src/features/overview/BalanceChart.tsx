import type { Overview } from '@mywallet/contracts';
import { formatBRL, monthName } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Tap } from '../../ui/Tap';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { ChartCard } from './ChartCard';

const HEIGHT = 140;
const PAD = 10;

/** Saldo somado dos bancos no fim de cada mês. */
export function BalanceChart({ history }: { history: Overview['balanceHistory'] }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(history.length - 1);
  const values = history.map((h) => h.balanceCents);
  const low = Math.min(0, ...values);
  const high = Math.max(1, ...values);
  const column = width / history.length;
  const x = (index: number) => column * index + column / 2;
  const y = (value: number) => PAD + (1 - (value - low) / (high - low)) * (HEIGHT - PAD * 2);
  const line = history.map((h, i) => `${i ? 'L' : 'M'}${x(i)} ${y(h.balanceCents)}`).join(' ');
  const area = `${line} L${x(history.length - 1)} ${y(low)} L${x(0)} ${y(low)} Z`;
  const current = history[selected]!;

  return (
    <ChartCard title="Saldo nos bancos" subtitle="No fim de cada mês, com a reserva">
      <Txt variant="title">{formatBRL(current.balanceCents)}</Txt>
      <Txt variant="caption" tone="muted">{`Em ${monthName(current.month)}`}</Txt>
      <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width ? (
          <Svg width={width} height={HEIGHT}>
            <Defs>
              <LinearGradient id="balance" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.accent} stopOpacity={0.35} />
                <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Line x1={0} x2={width} y1={y(low)} y2={y(low)} stroke={colors.line} strokeWidth={1} />
            <Path d={area} fill="url(#balance)" />
            <Path d={line} fill="none" stroke={colors.accent} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <Line x1={x(selected)} x2={x(selected)} y1={0} y2={HEIGHT} stroke={colors.line} strokeWidth={1} />
            <Circle cx={x(selected)} cy={y(current.balanceCents)} r={5} fill={colors.accent} stroke={colors.bg} strokeWidth={2} />
          </Svg>
        ) : (
          <View style={{ height: HEIGHT }} />
        )}
        <View style={styles.hits}>
          {history.map((h, index) => (
            <Tap
              key={h.month}
              accessibilityRole="button"
              accessibilityLabel={`Saldo em ${monthName(h.month)}: ${formatBRL(h.balanceCents)}`}
              effect="glow"
              onPress={() => setSelected(index)}
              onHoverIn={() => setSelected(index)}
              style={styles.hit}
            />
          ))}
        </View>
      </View>
      <View style={styles.labels}>
        {history.map((h, index) => (
          <Txt key={h.month} variant="caption" tone={index === selected ? 'ink' : 'muted'} style={styles.label}>
            {monthName(h.month).slice(0, 3)}
          </Txt>
        ))}
      </View>
    </ChartCard>
  );
}

const styles = StyleSheet.create({
  hits: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: space.xs },
  hit: { flex: 1, borderRadius: radius.sm, opacity: 0.4 },
  labels: { flexDirection: 'row' },
  label: { flex: 1, textAlign: 'center' },
});
