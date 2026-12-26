import { addMonths, monthName, type Month } from '@mywallet/domain';
import { Pressable, StyleSheet, View } from 'react-native';
import { space } from './theme';
import { Txt } from './Txt';

export function MonthSwitcher({ month, onChange }: { month: Month; onChange(month: Month): void }) {
  const step = (amount: number, label: string, symbol: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => onChange(addMonths(month, amount))} style={styles.arrow}>
      <Txt variant="title" tone="accent">{symbol}</Txt>
    </Pressable>
  );
  return (
    <View style={styles.wrap}>
      {step(-1, 'Mês anterior', '‹')}
      <Txt variant="heading" style={styles.label}>{`${monthName(month)} de ${month.slice(0, 4)}`}</Txt>
      {step(1, 'Próximo mês', '›')}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { minWidth: 160, textAlign: 'center' },
});
