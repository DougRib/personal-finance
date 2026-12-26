import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from './theme';
import { smooth, web } from './web';

export interface TapProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Como reage ao cursor: sobe (botões e cartões) ou só acende o fundo (linhas e menu). */
  effect?: 'lift' | 'glow';
}

/** Base de tudo que se toca: efeito ao passar o cursor e ao pressionar. */
export function Tap({ style, effect = 'lift', disabled, ...props }: TapProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={(state) => {
        const hovered = !disabled && (state as { hovered?: boolean }).hovered;
        return [
          smooth,
          web({ cursor: disabled ? 'default' : 'pointer' }),
          style,
          hovered &&
            (effect === 'lift'
              ? [{ transform: [{ translateY: -2 }], boxShadow: `0 8px 22px ${colors.shadow}` }, web({ filter: 'brightness(1.07)' })]
              : { backgroundColor: colors.wash }),
          state.pressed && { transform: [{ scale: 0.97 }], opacity: 0.85 },
        ];
      }}
    />
  );
}
