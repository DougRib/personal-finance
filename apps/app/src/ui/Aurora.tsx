import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from './theme';

const PLACES: ViewStyle[] = [
  { top: '-22%', left: '-18%' },
  { top: '8%', right: '-28%' },
  { bottom: '-26%', left: '12%' },
];

/** Mancha de cor macia que se move devagar. */
function Blob({ color, index, animate }: { color: string; index: number; animate: boolean }) {
  const still = useReducedMotion() || !animate;
  const drift = useSharedValue(0);
  useEffect(() => {
    if (!still) drift.value = withRepeat(withTiming(1, { duration: 11000 + index * 3000 }), -1, true);
  }, [drift, index, still]);
  const moving = useAnimatedStyle(() => ({
    transform: [{ translateX: drift.value * (index % 2 ? -60 : 70) }, { translateY: drift.value * (index === 2 ? -50 : 40) }],
  }));

  return (
    <Animated.View style={[styles.blob, PLACES[index], moving]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`blob${index}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.75} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="50" cy="50" r="50" fill={`url(#blob${index})`} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Fundo do app: gradiente com manchas de cor, para o vidro ter o que desfocar.
 * `animate` só nas telas de apresentação: mover o fundo sob vários vidros pesa no celular.
 */
export function Aurora({ children, animate = false }: { children: ReactNode; animate?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <LinearGradient
        colors={colors.backdrop as [string, string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
        {colors.blobs.map((color, index) => (
          <Blob key={index} color={color} index={index} animate={animate} />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: 'hidden' },
  blob: { position: 'absolute', width: '75%', aspectRatio: 1, minWidth: 420 },
});
