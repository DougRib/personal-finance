import { Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from './theme';

const variants = {
  display: { fontSize: 52, lineHeight: 60, fontWeight: '800', letterSpacing: -1.8 },
  hero: { fontSize: 42, lineHeight: 48, fontWeight: '700', letterSpacing: -1.2 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 21 },
  strong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type Tone =
  | 'ink' | 'muted' | 'accent' | 'paid' | 'late' | 'warn' | 'onAccent'
  | 'dangerInk' | 'warningInk' | 'successInk';

export function Txt({ variant = 'body', tone = 'ink', style, ...props }: TextProps & { variant?: keyof typeof variants; tone?: Tone }) {
  const { colors } = useTheme();
  return (
    <Text
      {...props}
      style={[variants[variant], { color: colors[tone], fontVariant: ['tabular-nums'] }, style]}
    />
  );
}
