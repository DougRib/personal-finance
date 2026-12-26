import type { Category, Overview } from '@mywallet/contracts';
import { formatBRL } from '@mywallet/domain';
import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

export function SpendingChart({ spending, categories }: { spending: Overview['spending']; categories: Category[] }) {
  const { colors } = useTheme();
  const max = spending[0]?.totalCents ?? 1;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Txt variant="heading">Para onde foi este mês</Txt>
      {spending.length === 0 ? <Txt tone="muted">Nenhum gasto neste mês.</Txt> : null}
      {spending.map((item) => (
        <View key={item.categoryId ?? 'none'} style={styles.row}>
          <View style={styles.labels}>
            <Txt>{categories.find((c) => c.id === item.categoryId)?.name ?? 'Sem categoria'}</Txt>
            <Txt tone="muted">{formatBRL(item.totalCents)}</Txt>
          </View>
          <View style={[styles.bar, { width: `${Math.max(1, (item.totalCents / max) * 100)}%`, backgroundColor: colors.accent }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, padding: space.lg, gap: space.md, flexGrow: 1, flexBasis: 300 },
  row: { gap: space.xs },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  bar: { height: 8, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
});
