import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

export const EXIT_MS = 220;

/** Entra subindo de leve e sai esmaecendo. `order` atrasa um pouco cada item, em cascata. */
export function Appear({ children, order = 0, style }: { children: ReactNode; order?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(order, 8) * 55).duration(420)}
      exiting={FadeOut.duration(EXIT_MS)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

const Closing = createContext(false);
/** Verdadeiro enquanto o elemento está se despedindo, antes de sair da tela. */
export const useClosing = () => useContext(Closing);

/** Segura o filho na tela o tempo da animação de saída. */
export function Presence({ children }: { children: ReactNode }) {
  const [kept, setKept] = useState(children);
  const open = Boolean(children);
  if (open && kept !== children) setKept(children);

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setKept(null), EXIT_MS);
    return () => clearTimeout(timer);
  }, [open]);

  return <Closing.Provider value={!open}>{open ? children : kept}</Closing.Provider>;
}
