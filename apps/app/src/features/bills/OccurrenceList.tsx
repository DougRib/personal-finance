import type { Occurrence } from '@mywallet/contracts';
import { formatBRL } from '@mywallet/domain';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { EmptyRow, Group, Row } from '../../ui/Group';
import { useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { OccurrenceSheet } from './OccurrenceSheet';
import { PaySheet } from './PaySheet';
import { statusText } from './status';

/** Contas com o círculo de pagar; tocar na linha abre os detalhes. */
export function OccurrenceList({ title, items, empty }: { title?: string; items: Occurrence[]; empty: string }) {
  const { colors } = useTheme();
  const [paying, setPaying] = useState<Occurrence | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((o) => o.id === openId);

  return (
    <>
      <Group title={title}>
        {items.length === 0 ? <EmptyRow text={empty} /> : null}
        {items.map((o) => {
          const paid = o.paidOn !== null;
          const status = statusText(o);
          const action = o.direction === 'pay' ? 'Pagar' : 'Receber';
          return (
            <Row
              key={o.id}
              title={o.name}
              subtitle={status.text}
              subtitleTone={status.tone}
              value={formatBRL(o.amountCents)}
              onPress={() => setOpenId(o.id)}
              left={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={paid ? `Ver pagamento de ${o.name}` : `${action} ${o.name}`}
                  onPress={() => (paid ? setOpenId(o.id) : setPaying(o))}
                  style={styles.check}
                >
                  <View style={[styles.circle, { borderColor: paid ? colors.paid : colors.muted, backgroundColor: paid ? colors.paid : 'transparent' }]}>
                    {paid ? <Txt variant="caption" style={{ color: colors.surface, fontWeight: '800' }}>✓</Txt> : null}
                  </View>
                </Pressable>
              }
            />
          );
        })}
      </Group>
      {paying ? <PaySheet occurrence={paying} onClose={() => setPaying(null)} /> : null}
      {open ? <OccurrenceSheet occurrence={open} onClose={() => setOpenId(null)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  check: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
