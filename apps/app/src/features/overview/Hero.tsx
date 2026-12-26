import type { Overview } from '@mywallet/contracts';
import { formatBRL, monthName, type Month } from '@mywallet/domain';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { Badge } from '../../ui/Badge';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

/** O número que responde à pergunta principal: quanto sobra de verdade neste mês. */
export function Hero({ forecast, month, late, soon }: { forecast: Overview['forecast']; month: Month; late: number; soon: number }) {
  const { colors } = useTheme();
  const on = { color: colors.onHero };
  return (
    <View style={[styles.shadow, { boxShadow: `0 18px 40px ${colors.shadow}` }]}>
      <LinearGradient colors={colors.hero as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={[styles.glow, styles.glowTop, { backgroundColor: colors.heroGlow }]} />
        <View style={[styles.glow, styles.glowBottom, { backgroundColor: colors.heroGlow }]} />
        <Txt variant="heading" style={on}>{`Depois das contas de ${monthName(month)}, sobram`}</Txt>
        <Txt variant="display" style={on} testID="free">{formatBRL(forecast.freeCents)}</Txt>
        <Txt style={on}>
          {`${formatBRL(forecast.availableCents)} em conta` +
            (forecast.toReceiveCents ? `, mais ${formatBRL(forecast.toReceiveCents)} a receber` : '') +
            `, menos ${formatBRL(forecast.toPayCents)} a pagar.`}
        </Txt>
        {late || soon ? (
          <View style={styles.alerts}>
            {late ? <Badge tone="danger" label={late === 1 ? '1 conta atrasada' : `${late} contas atrasadas`} /> : null}
            {soon ? <Badge tone="warning" label={soon === 1 ? '1 vence em até 3 dias' : `${soon} vencem em até 3 dias`} /> : null}
          </View>
        ) : null}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.lg },
  card: { borderRadius: radius.lg, padding: space.xl, gap: space.xs, overflow: 'hidden' },
  glow: { position: 'absolute', borderRadius: 999 },
  glowTop: { width: 260, height: 260, top: -150, right: -60 },
  glowBottom: { width: 180, height: 180, bottom: -120, right: 130 },
  alerts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
});
