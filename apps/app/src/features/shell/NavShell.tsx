import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlerts } from '../overview/useAlerts';
import { APP_NAME } from '../../lib/config';
import { useSession } from '../../lib/session';
import { Aurora } from '../../ui/Aurora';
import { Glass } from '../../ui/Glass';
import { Icon, type IconName } from '../../ui/Icon';
import { Presence } from '../../ui/motion';
import { Sheet } from '../../ui/Sheet';
import { Tap } from '../../ui/Tap';
import { radius, space, useTheme, WIDE } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

const SECTIONS = [
  { href: '/', label: 'Início', icon: 'home' },
  { href: '/bills', label: 'Contas', icon: 'receipt' },
  { href: '/cards', label: 'Cartões', icon: 'card' },
  { href: '/history', label: 'Histórico', icon: 'time' },
  { href: '/accounts', label: 'Bancos', icon: 'wallet' },
  { href: '/settings', label: 'Ajustes', icon: 'settings' },
] as const;

/** No celular a barra mostra o que mais se usa; o resto fica no menu. */
const TABS = ['/', '/cards', '/bills', '/history'];

type Section = (typeof SECTIONS)[number];

/** Selo numérico de uma aba: vermelho se há atraso, amarelo se algo vence em breve. */
interface Alert {
  count: number;
  urgent: boolean;
  description: string;
}

function alertOf({ late, soon }: { late: number; soon: number }): Alert | undefined {
  if (late) return { count: late, urgent: true, description: late === 1 ? '1 atrasada' : `${late} atrasadas` };
  if (soon) return { count: soon, urgent: false, description: soon === 1 ? '1 vence em breve' : `${soon} vencem em breve` };
  return undefined;
}

function NavLink({ section, active, stacked, alert, onPress }: {
  section: Section;
  active: boolean;
  stacked?: boolean;
  alert?: Alert;
  onPress?(): void;
}) {
  const { colors } = useTheme();
  const tone = active ? 'onAccent' : 'muted';
  return (
    <Tap
      accessibilityRole="link"
      accessibilityLabel={alert ? `${section.label}, ${alert.description}` : section.label}
      aria-current={active ? 'page' : undefined}
      effect={active ? 'lift' : 'glow'}
      onPress={() => {
        onPress?.();
        router.replace(section.href);
      }}
      style={stacked ? styles.tab : styles.item}
    >
      {active ? (
        <LinearGradient colors={colors.gradient as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.pill]} />
      ) : null}
      <Icon name={(active ? section.icon : `${section.icon}-outline`) as IconName} size={stacked ? 22 : 20} tone={tone} />
      <Txt variant={active ? 'strong' : 'body'} tone={tone} style={stacked && styles.tabText}>
        {section.label}
      </Txt>
      {alert ? (
        <View aria-hidden style={[stacked ? styles.corner : styles.end, styles.count, { backgroundColor: alert.urgent ? colors.dangerBg : colors.warningBg }]}>
          <Txt variant="caption" tone={alert.urgent ? 'dangerInk' : 'warningInk'} style={styles.countText}>{alert.count}</Txt>
        </View>
      ) : null}
    </Tap>
  );
}

/** Barra lateral em telas largas; barra flutuante com menu no celular e em janelas estreitas. */
export function NavShell({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const session = useSession();
  const wide = useWindowDimensions().width >= WIDE;
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  const inTabs = TABS.includes(path);
  const alerts = useAlerts();
  const badges: Partial<Record<Section['href'], Alert>> = { '/bills': alertOf(alerts.bills), '/cards': alertOf(alerts.invoices) };

  return (
    <Aurora>
      <View style={[styles.fill, wide && styles.row, { paddingTop: insets.top }]}>
        {wide ? (
          <Glass style={styles.side}>
            <Txt variant="title" tone="accent" style={styles.brand}>{APP_NAME}</Txt>
            {SECTIONS.map((section) => (
              <NavLink key={section.href} section={section} active={path === section.href} alert={badges[section.href]} />
            ))}
            <View style={styles.grow} />
            <Txt variant="caption" tone="muted" numberOfLines={1} style={styles.who}>
              {session.user?.name ?? session.user?.email}
            </Txt>
          </Glass>
        ) : null}
        <View style={styles.fill}>{children}</View>
        {wide ? null : (
          <Glass strong style={[styles.tabs, { bottom: space.md + insets.bottom }]}>
            {SECTIONS.filter((s) => TABS.includes(s.href))
              .sort((a, b) => TABS.indexOf(a.href) - TABS.indexOf(b.href))
              .map((section) => (
                <NavLink key={section.href} section={section} stacked active={path === section.href} alert={badges[section.href]} />
              ))}
            <Tap accessibilityRole="button" effect="glow" onPress={() => setMenu(true)} style={styles.tab}>
              <Icon name="menu" size={22} tone={inTabs ? 'muted' : 'accent'} />
              <Txt tone={inTabs ? 'muted' : 'accent'} style={styles.tabText}>Menu</Txt>
            </Tap>
          </Glass>
        )}
      </View>
      <Presence>
        {menu && !wide ? (
          <Sheet title="Menu" icon="menu" onClose={close}>
            <Txt variant="caption" tone="muted">{session.user?.name ?? session.user?.email}</Txt>
            <View style={styles.menu}>
              {SECTIONS.map((section) => (
                <NavLink key={section.href} section={section} active={path === section.href} alert={badges[section.href]} onPress={close} />
              ))}
              <Tap accessibilityRole="button" effect="glow" onPress={() => void session.signOut()} style={styles.item}>
                <Icon name="log-out-outline" tone="late" />
                <Txt tone="late">Sair da conta</Txt>
              </Tap>
            </View>
          </Sheet>
        ) : null}
      </Presence>
    </Aurora>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  row: { flexDirection: 'row' },
  side: { width: 224, margin: space.md, marginRight: 0, padding: space.md, paddingTop: space.xl, gap: space.xs },
  brand: { paddingHorizontal: space.md, paddingBottom: space.lg },
  who: { paddingHorizontal: space.md },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderRadius: radius.sm },
  pill: { borderRadius: radius.sm },
  tabs: { position: 'absolute', left: space.md, right: space.md, flexDirection: 'row', padding: space.xs, gap: space.xs },
  tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.sm },
  tabText: { fontSize: 11, lineHeight: 14 },
  count: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 11, lineHeight: 14, fontWeight: '800' },
  end: { marginLeft: 'auto' },
  corner: { position: 'absolute', top: 4, right: '18%' },
  menu: { gap: space.xs },
});
