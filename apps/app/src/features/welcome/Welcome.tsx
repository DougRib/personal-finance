import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Aurora } from '../../ui/Aurora';
import { EXIT_MS, useClosing } from '../../ui/motion';
import { space } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

const DURATION = 2400;

/** Apresentação logo após entrar: a saudação aparece e o nome se forma letra por letra. */
export function Welcome({ name, onDone }: { name: string; onDone(): void }) {
  const closing = useClosing();

  useEffect(() => {
    const timer = setTimeout(onDone, DURATION);
    return () => clearTimeout(timer);
  }, [onDone]);

  if (closing) return null;
  return (
    <Animated.View exiting={FadeOut.duration(EXIT_MS * 2)} style={StyleSheet.absoluteFill}>
      <Aurora animate>
        <Pressable style={styles.center} onPress={onDone} accessibilityLabel={`Boas-vindas${name ? `, ${name}` : ''}. Toque para pular.`}>
          <Animated.View entering={ZoomIn.duration(900)}>
            <Animated.View entering={FadeIn.duration(900)}>
              <Txt variant="display" style={styles.hello}>Boas-vindas</Txt>
            </Animated.View>
          </Animated.View>
          <View style={styles.name}>
            {[...name].map((letter, index) => (
              <Animated.View key={index} entering={FadeInDown.delay(600 + index * 60).duration(520)}>
                <Txt variant="hero" tone="accent">{letter === ' ' ? '\u00a0' : letter}</Txt>
              </Animated.View>
            ))}
          </View>
        </Pressable>
      </Aurora>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md },
  hello: { textAlign: 'center' },
  name: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
