import type { Card } from '@mywallet/contracts';
import { formatBRL, limitAlert } from '@mywallet/domain';
import { StyleSheet, View } from 'react-native';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Glass } from '../../ui/Glass';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

/** Limite usado e disponível. As parcelas futuras já ocupam o limite. */
export function CardSummary({ card, onEdit }: { card: Card; onEdit(): void }) {
  const { colors } = useTheme();
  const available = card.limitCents - card.usedCents;
  const used = Math.min(1, Math.max(0, card.usedCents / card.limitCents));
  const alert = limitAlert(card.usedCents, card.limitCents);
  const bar = { ok: colors.accent, near: colors.warningMark, over: colors.dangerBg }[alert];

  return (
    <Glass style={styles.box}>
      <View style={styles.header}>
        <View>
          <Txt variant="heading">{card.name}</Txt>
          <Txt variant="caption" tone="muted">{`Fecha dia ${card.closingDay}, vence dia ${card.dueDay}`}</Txt>
        </View>
        <Button variant="plain" label="Editar cartão" onPress={onEdit} />
      </View>
      <View style={[styles.track, { backgroundColor: colors.wash }]}>
        <View style={[styles.fill, { width: `${used * 100}%`, backgroundColor: bar }]} />
      </View>
      {alert === 'ok' ? null : (
        <Badge
          tone={alert === 'over' ? 'danger' : 'warning'}
          label={alert === 'over' ? 'Limite estourado' : `${Math.round(used * 100)}% do limite usado`}
        />
      )}
      <Txt tone={available < 0 ? 'late' : 'muted'}>
        {`${formatBRL(card.usedCents)} usados de ${formatBRL(card.limitCents)}. ` +
          (available < 0 ? `Passou ${formatBRL(-available)}.` : `Disponível ${formatBRL(available)}.`)}
      </Txt>
    </Glass>
  );
}

const styles = StyleSheet.create({
  box: { padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
});
