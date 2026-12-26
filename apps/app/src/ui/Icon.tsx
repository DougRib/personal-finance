import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useTheme } from './theme';
import type { Tone } from './Txt';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, tone = 'ink' }: { name: IconName; size?: number; tone?: Tone }) {
  const { colors } = useTheme();
  // Enfeite: o leitor de tela lê o texto do botão, não o desenho.
  return <Ionicons aria-hidden importantForAccessibility="no" name={name} size={size} color={colors[tone]} />;
}
