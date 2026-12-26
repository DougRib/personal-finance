import { useEffect, useState, useSyncExternalStore } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dismissToast, getToasts, subscribeToasts } from '../lib/toast';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { radius, space, useTheme, WIDE } from './theme';
import { Txt } from './Txt';

// Há um lugar para os avisos na raiz e outro em cada folha aberta, porque a folha fica
// por cima de tudo. Só o último montado desenha.
let hosts: number[] = [];
let nextHost = 1;
const listeners = new Set<() => void>();
const setHosts = (next: number[]) => {
  hosts = next;
  listeners.forEach((listener) => listener());
};
const subscribeHosts = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const topHost = () => hosts.at(-1);

/** Avisos de canto: embaixo à direita em tela larga, no alto no celular. */
export function ToastViewport() {
  const { colors } = useTheme();
  const wide = useWindowDimensions().width >= WIDE;
  const insets = useSafeAreaInsets();
  const [id] = useState(() => nextHost++);
  const top = useSyncExternalStore(subscribeHosts, topHost, topHost);
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getToasts);

  useEffect(() => {
    setHosts([...hosts, id]);
    return () => setHosts(hosts.filter((h) => h !== id));
  }, [id]);

  if (top !== id) return null;
  return (
    <View pointerEvents="box-none" style={[styles.area, wide ? styles.corner : [styles.across, { top: insets.top + space.sm }]]}>
      {toasts.map((toast) => {
        const failed = toast.kind === 'error';
        return (
          <Animated.View key={toast.id} entering={FadeInDown.duration(260)} exiting={FadeOut.duration(200)} layout={LinearTransition.duration(200)}>
            <Glass strong style={[styles.toast, { borderColor: failed ? colors.dangerBg : colors.paid }]}>
              <View role={failed ? 'alert' : 'status'} style={styles.body}>
                <View style={[styles.mark, { backgroundColor: failed ? colors.dangerBg : colors.paid }]}>
                  <Icon name={failed ? 'alert' : 'checkmark'} size={18} tone={failed ? 'dangerInk' : 'onAccent'} />
                </View>
                <Txt variant="strong" style={styles.text}>{toast.message}</Txt>
              </View>
              <Tap accessibilityRole="button" accessibilityLabel="Dispensar aviso" effect="glow" onPress={() => dismissToast(toast.id)} style={styles.close}>
                <Icon name="close" size={16} tone="muted" />
              </Tap>
            </Glass>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { position: 'absolute', gap: space.sm, zIndex: 1000 },
  corner: { right: space.lg, bottom: space.lg, width: 340 },
  across: { left: space.md, right: space.md },
  toast: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.md },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  mark: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  close: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
