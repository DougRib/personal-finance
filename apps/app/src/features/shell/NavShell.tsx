import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '../../lib/config';
import { radius, space, useTheme, WIDE } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

const SECTIONS = [
  { href: '/', label: 'Início' },
  { href: '/bills', label: 'Contas' },
  { href: '/cards', label: 'Cartões' },
  { href: '/history', label: 'Histórico' },
  { href: '/accounts', label: 'Bancos' },
  { href: '/settings', label: 'Ajustes' },
] as const;

/** Barra lateral em telas largas; barra de abas embaixo no celular. */
export function NavShell({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const wide = useWindowDimensions().width >= WIDE;
  const insets = useSafeAreaInsets();
  const path = usePathname();

  const items = SECTIONS.map(({ href, label }) => {
    const active = path === href;
    return (
      <Pressable
        key={href}
        accessibilityRole="link"
        aria-current={active ? 'page' : undefined}
        onPress={() => router.replace(href)}
        style={[wide ? styles.sideItem : styles.tabItem, active && { backgroundColor: colors.wash }]}
      >
        <Txt variant={active ? 'strong' : 'body'} tone={active ? 'ink' : 'muted'} style={!wide && styles.tabText}>
          {label}
        </Txt>
      </Pressable>
    );
  });

  return (
    <View style={[styles.fill, wide && styles.row, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      {wide ? (
        <View style={[styles.side, { borderRightColor: colors.line }]}>
          <Txt variant="title" tone="accent" style={styles.brand}>{APP_NAME}</Txt>
          {items}
        </View>
      ) : null}
      <View style={styles.fill}>{children}</View>
      {wide ? null : (
        <View style={[styles.tabs, { backgroundColor: colors.raised, borderTopColor: colors.line, paddingBottom: space.sm + insets.bottom }]}>
          {items}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row' },
  side: { width: 216, padding: space.md, paddingTop: space.xl, gap: space.xs, borderRightWidth: 1 },
  brand: { paddingHorizontal: space.md, paddingBottom: space.lg },
  sideItem: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.sm },
  tabs: { flexDirection: 'row', paddingTop: space.sm, paddingHorizontal: space.xs, borderTopWidth: 1 },
  tabItem: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  tabText: { fontSize: 12 },
});
