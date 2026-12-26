import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Glass } from '../../ui/Glass';
import { space } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

export function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Glass style={styles.card}>
      <View>
        <Txt variant="heading">{title}</Txt>
        {subtitle ? <Txt variant="caption" tone="muted">{subtitle}</Txt> : null}
      </View>
      {children}
    </Glass>
  );
}

export function LegendKey({ label, color }: { label: string; color: string }) {
  return (
    <View style={styles.key}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Txt variant="caption" tone="muted">{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.md, flexGrow: 1, flexBasis: 340, minWidth: 0 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
});
