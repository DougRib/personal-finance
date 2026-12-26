import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Tap } from './Tap';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

interface Props {
  label: string;
  onPress(): void;
  variant?: 'primary' | 'secondary' | 'plain' | 'danger' | 'solidDanger';
  busy?: boolean;
  icon?: IconName;
}

export function Button({ label, onPress, variant = 'primary', busy = false, icon }: Props) {
  const { colors } = useTheme();
  const tone = ({ primary: 'onAccent', secondary: 'accent', plain: 'accent', danger: 'late', solidDanger: 'dangerInk' } as const)[variant];
  return (
    <Tap
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'secondary' && { backgroundColor: colors.glass, borderColor: colors.glassEdge, borderWidth: 1 },
        variant === 'danger' && { backgroundColor: colors.dangerSoft },
        variant === 'solidDanger' && { backgroundColor: colors.dangerBg },
        busy && styles.busy,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={colors.gradient as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.fill]} />
      ) : null}
      {busy ? (
        <ActivityIndicator color={colors[tone]} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={18} tone={tone} /> : null}
          <Txt variant="strong" tone={tone}>{label}</Txt>
        </>
      )}
    </Tap>
  );
}

/** Ação que não volta: pede um segundo toque. Funciona igual na web e no celular. */
export function ConfirmButton({ label, confirmLabel, onConfirm }: { label: string; confirmLabel: string; onConfirm(): void }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      variant={armed ? 'solidDanger' : 'danger'}
      icon="trash-outline"
      label={armed ? confirmLabel : label}
      onPress={() => (armed ? onConfirm() : setArmed(true))}
    />
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46, paddingHorizontal: space.xl, borderRadius: radius.pill,
    flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
  },
  fill: { borderRadius: radius.pill },
  busy: { opacity: 0.7 },
});
