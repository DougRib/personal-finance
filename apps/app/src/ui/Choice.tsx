import { StyleSheet, View } from 'react-native';
import { Tap } from './Tap';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

export interface Option<T> {
  value: T;
  label: string;
}

/** Escolha única em pílulas. */
export function Choice<T extends string | null>({ label, options, value, onChange }: {
  label?: string;
  options: Option<T>[];
  value: T;
  onChange(value: NoInfer<T>): void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {label ? <Txt variant="caption" tone="muted">{label}</Txt> : null}
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Tap
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              onPress={() => onChange(option.value)}
              style={[styles.chip, { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.wash : colors.field }]}
            >
              <Txt variant={selected ? 'strong' : 'body'}>{option.label}</Txt>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minHeight: 40, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center' },
});
