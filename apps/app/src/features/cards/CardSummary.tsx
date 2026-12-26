import type { Card } from '@mywallet/contracts';
import { formatBRL } from '@mywallet/domain';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../ui/Button';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

/** Limite usado e disponível. As parcelas futuras já ocupam o limite. */
export function CardSummary({ card, onEdit }: { card: Card; onEdit(): void }) {
  const { colors } = useTheme();
  const available = card.limitCents - card.usedCents;
  const used = Math.min(1, Math.max(0, card.usedCents / card.limitCents));

  return (
    <View style={[styles.box, { backgroundColor: colors.surface }]}>
      <View style={styles.header}>
        <View>
          <Txt variant="heading">{card.name}</Txt>
          <Txt variant="caption" tone="muted">{`Fecha dia ${card.closingDay}, vence dia ${card.dueDay}`}</Txt>
        </View>
        <Button variant="plain" label="Editar cartão" onPress={onEdit} />
      </View>
      <View style={[styles.track, { backgroundColor: colors.wash }]}>
        <View style={[styles.fill, { width: `${used * 100}%`, backgroundColor: available < 0 ? colors.late : colors.accent }]} />
      </View>
      <Txt tone={available < 0 ? 'late' : 'muted'}>
        {`${formatBRL(card.usedCents)} usados de ${formatBRL(card.limitCents)}. ` +
          (available < 0 ? `Passou ${formatBRL(-available)}.` : `Disponível ${formatBRL(available)}.`)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
});
