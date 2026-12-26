import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { space } from './theme';
import { Txt, type Tone } from './Txt';

interface Props {
  label: string;
  value: string;
  note?: string;
  icon: IconName;
  tone?: Tone;
}

/** Cartão de um número só, com o que ele é e uma nota curta. */
export function StatCard({ label, value, note, icon, tone = 'accent' }: Props) {
  // No celular cabem dois por linha, com o valor um pouco menor.
  const narrow = useWindowDimensions().width < 500;
  return (
    <Glass style={[styles.tile, narrow && styles.small]}>
      <View style={styles.head}>
        <Icon name={icon} size={18} tone={tone} />
        <Txt variant="caption" tone="muted" numberOfLines={2} style={styles.label}>{label}</Txt>
      </View>
      <Txt variant="title" style={narrow && styles.value}>{value}</Txt>
      {note ? <Txt variant="caption" tone="muted">{note}</Txt> : null}
    </Glass>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: { flexGrow: 1, flexBasis: 190, padding: space.lg, gap: space.xs },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flexShrink: 1 },
  small: { flexBasis: 140, padding: space.md },
  value: { fontSize: 20, lineHeight: 26 },
});
