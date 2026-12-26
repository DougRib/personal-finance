import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, useTheme } from './theme';
import { web } from './web';

/** Cartão de vidro fosco sobre o fundo colorido. */
export function Glass({ children, style, strong = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const { colors, scheme } = useTheme();
  return (
    <View
      style={[
        styles.glass,
        {
          backgroundColor: strong ? colors.raised : colors.glass,
          borderColor: colors.glassEdge,
          boxShadow: `0 12px 32px ${colors.shadow}`,
        },
        web({ backdropFilter: 'blur(26px) saturate(170%)', WebkitBackdropFilter: 'blur(26px) saturate(170%)' }),
        style,
      ]}
    >
      {/* No iPhone o desfoque é nativo; no Android basta o fundo translúcido. */}
      {Platform.OS === 'ios' ? (
        <BlurView intensity={36} tint={scheme} style={[StyleSheet.absoluteFill, styles.blur]} />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  glass: { borderRadius: radius.lg, borderWidth: 1 },
  blur: { borderRadius: radius.lg, overflow: 'hidden' },
});
