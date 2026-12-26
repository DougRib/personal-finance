import { addMonths, monthName, type Month } from '@mywallet/domain';
import { StyleSheet, View } from 'react-native';
import { Tap } from './Tap';
import { space } from './theme';
import { Txt } from './Txt';

export function MonthSwitcher({ month, onChange }: { month: Month; onChange(month: Month): void }) {
  const step = (amount: number, label: string, symbol: string) => (
    <Tap accessibilityRole="button" accessibilityLabel={label} onPress={() => onChange(addMonths(month, amount))} style={styles.arrow}>
      <Txt variant="title" tone="accent">{symbol}</Txt>
    </Tap>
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
  arrow: { width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  label: { minWidth: 160, textAlign: 'center' },
});
