import { StyleSheet, View } from 'react-native';
import { Tap } from './Tap';
import { useTheme } from './theme';
import { Txt } from './Txt';

/** Círculo de marcar como pago, no começo de uma linha. */
export function CheckButton({ checked, label, onPress }: { checked: boolean; label: string; onPress(): void }) {
  const { colors } = useTheme();
  return (
    <Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.check}>
      <View style={[styles.circle, { borderColor: checked ? colors.paid : colors.muted, backgroundColor: checked ? colors.paid : 'transparent' }]}>
        {checked ? <Txt variant="caption" style={{ color: colors.bg, fontWeight: '800' }}>✓</Txt> : null}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  check: { width: 36, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
