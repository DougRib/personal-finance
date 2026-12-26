import { dueAlert, dueDateIn, formatBRL, monthName, monthOf, sumCents, todayISO, type Cents, type ISODate } from '@mywallet/domain';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Glass } from '../../ui/Glass';
import { space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
export interface DueItem {
  id: string;
  name: string;
  dueOn: ISODate;
  amountCents: Cents;
  paid: boolean;
}

/** Cada conta ou fatura no dia em que vence: altura pelo valor, cheia quando paga. */
export function DueRuler({ items }: { items: DueItem[] }) {
  const { colors } = useTheme();
  const today = todayISO();
  const month = monthOf(today);
  const bills = items.filter((o) => monthOf(o.dueOn) === month);
  const [selected, setSelected] = useState<number | null>(null);
  const days = Number(dueDateIn(month, 31).slice(8));
  const onDay = (day: number) => bills.filter((o) => Number(o.dueOn.slice(8)) === day);
  const max = Math.max(1, ...Array.from({ length: days }, (_, i) => sumCents(onDay(i + 1).map((o) => o.amountCents))));
  const detail = selected ? onDay(selected) : [];

  return (
    <Glass style={styles.card}>
      <Txt variant="heading">{`Vencimentos de ${monthName(month)}`}</Txt>
      <View style={styles.days}>
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const due = onDay(day);
          const total = sumCents(due.map((o) => o.amountCents));
          const levels = due.map((o) => dueAlert(o, today));
          const late = levels.includes('late');
          const soon = !late && levels.includes('soon');
          const paid = due.length > 0 && due.every((o) => o.paid);
          const color = late ? colors.dangerBg : soon ? colors.warningMark : colors.accent;
          const isToday = day === Number(today.slice(8));
          return (
            <Pressable
              key={day}
              disabled={!due.length}
              accessibilityLabel={due.length ? `Dia ${day}: ${formatBRL(total)}, ${late ? 'atrasado' : paid ? 'pago' : soon ? 'vence em breve' : 'a pagar'}` : undefined}
              onPress={() => setSelected(day)}
              style={styles.day}
            >
              {due.length ? (
                <View style={styles.mark}>
                  <View style={[styles.head, { borderColor: color, backgroundColor: paid ? color : 'transparent' }]} />
                  <View style={{ width: 3, borderRadius: 2, height: 10 + Math.sqrt(total / max) * 80, backgroundColor: color, opacity: late || soon ? 1 : 0.5 }} />
                </View>
              ) : null}
              <View style={[styles.number, { borderTopColor: colors.line }]}>
                <Txt variant="caption" tone={isToday ? 'ink' : 'muted'} style={[styles.numberText, isToday && styles.today]}>
                  {/* Em telas estreitas não cabem 31 números. */}
                  {isToday || day === 1 || (day % 5 === 0 && Math.abs(day - Number(today.slice(8))) > 2) ? day : ' '}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Txt variant="caption" tone="muted">
        {detail.length
          ? detail.map((o) => `${o.name}: ${formatBRL(o.amountCents)}`).join(', ')
          : bills.length
            ? 'Cheia: paga. Vazada: a pagar. Vermelha: atrasada. Amarela: vence em breve. Toque para ver.'
            : 'Nenhuma conta neste mês.'}
      </Txt>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.md },
  days: { flexDirection: 'row', height: 130, alignItems: 'stretch' },
  day: { flex: 1, minWidth: 0, justifyContent: 'flex-end', alignItems: 'center' },
  mark: { alignItems: 'center', width: '100%' },
  head: { width: '90%', maxWidth: 13, aspectRatio: 1, borderRadius: 999, borderWidth: 2 },
  number: { width: '100%', height: 20, borderTopWidth: 1, alignItems: 'center', overflow: 'visible' },
  numberText: { fontSize: 11, width: 18, textAlign: 'center' },
  today: { fontWeight: '800' },
});
