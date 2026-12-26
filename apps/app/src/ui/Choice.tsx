import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Tap } from './Tap';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

export interface Option<T> {
  value: T;
  label: string;
  icon?: IconName;
}

/** Escolha única: pílulas soltas, ou um controle segmentado quando são poucas opções fixas. */
export function Choice<T extends string | null>({ label, options, value, onChange, segmented = false }: {
  label?: string;
  options: Option<T>[];
  value: T;
  onChange(value: NoInfer<T>): void;
  segmented?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {label ? <Txt variant="caption" tone="muted">{label}</Txt> : null}
      <View
        style={[styles.options, segmented && [styles.track, { backgroundColor: colors.field, borderColor: colors.line }]]}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Tap
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              effect={segmented ? 'glow' : 'lift'}
              onPress={() => onChange(option.value)}
              style={[
                styles.chip,
                segmented && styles.segment,
                {
                  borderColor: selected ? colors.accent : segmented ? 'transparent' : colors.line,
                  backgroundColor: selected ? colors.wash : segmented ? 'transparent' : colors.field,
                },
              ]}
            >
              {option.icon ? <Icon name={option.icon} size={15} tone={selected ? 'accent' : 'muted'} /> : null}
              <Txt variant={selected ? 'strong' : 'body'} tone={selected && segmented ? 'accent' : 'ink'} numberOfLines={1}>
                {option.label}
              </Txt>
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
  track: { flexWrap: 'nowrap', gap: 4, padding: 4, borderWidth: 1, borderRadius: radius.pill },
  chip: { minHeight: 40, paddingHorizontal: space.md, gap: 6, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  segment: { flex: 1, minHeight: 36, paddingHorizontal: space.sm },
});
