import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';
import { smooth, web } from './web';

/** `amount`: o valor em dinheiro, grande e centralizado, que é o que mais importa no formulário. */
export function Field({ label, amount = false, ...props }: TextInputProps & { label: string; amount?: boolean }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Txt variant="caption" tone="muted" style={amount && styles.center}>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        placeholder={amount ? 'R$ 0,00' : props.placeholder}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        style={[
          styles.input,
          smooth,
          web({ outlineStyle: 'none' }),
          { borderColor: focused ? colors.accent : colors.line, backgroundColor: colors.field, color: colors.ink },
          focused && { boxShadow: `0 0 0 4px ${colors.wash}` },
          amount && styles.amount,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  center: { textAlign: 'center' },
  amount: { minHeight: 72, fontSize: 32, fontWeight: '700', textAlign: 'center', borderRadius: radius.md },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.md, fontSize: 16 },
});
