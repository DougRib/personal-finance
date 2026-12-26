import { StyleSheet, View } from 'react-native';
import { Icon } from './Icon';
import { radius, useTheme } from './theme';
import { Txt } from './Txt';

export type BadgeTone = 'danger' | 'warning' | 'success' | 'neutral';

const LOOK = {
  danger: { background: 'dangerBg', ink: 'dangerInk', icon: 'alert-circle' },
  warning: { background: 'warningBg', ink: 'warningInk', icon: 'time' },
  success: { background: 'successBg', ink: 'successInk', icon: 'checkmark-circle' },
  neutral: { background: 'wash', ink: 'ink', icon: 'calendar-outline' },
} as const;

/** Selo de situação: a cor diz a gravidade; o ícone e o texto dizem o que é. */
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors } = useTheme();
  const look = LOOK[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors[look.background] }]}>
      <Icon name={look.icon} size={13} tone={look.ink} />
      <Txt variant="caption" tone={look.ink} style={styles.text}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 2, borderRadius: radius.pill },
  text: { flexShrink: 1, fontSize: 12, lineHeight: 17, fontWeight: '600' },
});
