import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Txt variant="caption" tone="muted">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        style={[styles.input, { borderColor: colors.line, backgroundColor: colors.surface, color: colors.ink }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  input: { minHeight: 46, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.md, fontSize: 16 },
});
