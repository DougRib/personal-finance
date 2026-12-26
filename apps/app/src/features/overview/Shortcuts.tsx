import { StyleSheet, View } from 'react-native';
import { Glass } from '../../ui/Glass';
import { Icon, type IconName } from '../../ui/Icon';
import { Tap } from '../../ui/Tap';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

export interface Shortcut {
  label: string;
  icon: IconName;
  onPress(): void;
}

/** Botões grandes para o que mais se faz. */
export function Shortcuts({ items }: { items: Shortcut[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <Tap key={item.label} accessibilityRole="button" accessibilityLabel={item.label} onPress={item.onPress} style={styles.tap}>
          <Glass style={styles.tile}>
            <View style={[styles.icon, { backgroundColor: colors.wash }]}>
              <Icon name={item.icon} size={22} tone="accent" />
            </View>
            <Txt variant="caption" style={styles.label}>{item.label}</Txt>
          </Glass>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tap: { flexGrow: 1, flexBasis: 100, borderRadius: radius.lg },
  tile: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg, paddingHorizontal: space.sm },
  icon: { width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', fontWeight: '600' },
});
