import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

interface Props {
  label: string;
  onPress(): void;
  variant?: 'primary' | 'secondary' | 'plain' | 'danger';
  busy?: boolean;
}

export function Button({ label, onPress, variant = 'primary', busy = false }: Props) {
  const { colors } = useTheme();
  const background = { primary: colors.accent, secondary: colors.wash, plain: 'transparent', danger: 'transparent' }[variant];
  const tone = ({ primary: 'onAccent', secondary: 'accent', plain: 'accent', danger: 'late' } as const)[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: background, opacity: pressed || busy ? 0.7 : 1 }]}
    >
      {busy ? <ActivityIndicator color={colors[tone]} /> : <Txt variant="strong" tone={tone}>{label}</Txt>}
    </Pressable>
  );
}

/** Ação que não volta: pede um segundo toque. Funciona igual na web e no celular. */
export function ConfirmButton({ label, confirmLabel, onConfirm }: { label: string; confirmLabel: string; onConfirm(): void }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button variant="danger" label={armed ? confirmLabel : label} onPress={() => (armed ? onConfirm() : setArmed(true))} />
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, paddingHorizontal: space.xl, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
