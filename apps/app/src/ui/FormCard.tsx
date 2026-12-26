import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

/** Cartão que agrupa campos relacionados dentro de uma folha. */
export function FormCard({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.glass, borderColor: colors.glassEdge }]}>
      {title ? <Txt variant="strong">{title}</Txt> : null}
      {children}
    </View>
  );
}

/** Dois campos curtos lado a lado. */
export function FieldRow({ children }: { children: ReactNode[] }) {
  return (
    <View style={styles.row}>
      {children.map((child, index) => (
        <View key={index} style={styles.cell}>{child}</View>
      ))}
    </View>
  );
}

/** Pares de nome e valor, para as folhas de detalhe. */
export function Details({ items }: { items: [label: string, value: string | null | undefined][] }) {
  const { colors } = useTheme();
  const filled = items.filter(([, value]) => value);
  return (
    <FormCard>
      {filled.map(([label, value], index) => (
        <View key={label} style={[styles.detail, index > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}>
          <Txt tone="muted">{label}</Txt>
          <Txt variant="strong" style={styles.value}>{value}</Txt>
        </View>
      ))}
    </FormCard>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.md, padding: space.md, gap: space.md },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' },
  cell: { flex: 1, minWidth: 0 },
  detail: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingTop: space.xs },
  value: { flexShrink: 1, textAlign: 'right' },
  summary: { alignItems: 'center', gap: space.sm },
});

/** Topo das folhas de detalhe: o valor em destaque e o selo de situação. */
export function Summary({ value, children }: { value?: string; children?: ReactNode }) {
  return (
    <View style={styles.summary}>
      {value ? <Txt variant="hero">{value}</Txt> : null}
      <View>{children}</View>
    </View>
  );
}
