import { formatBRL, monthOf, sumCents, todayISO, type BillDirection } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useOccurrences } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Glass } from '../../ui/Glass';
import { MonthSwitcher } from '../../ui/MonthSwitcher';
import { Screen, Status } from '../../ui/Screen';
import { StatCard, StatRow } from '../../ui/StatCard';
import { space } from '../../ui/theme';
import { Presence } from '../../ui/motion';
import { BillSheet } from './BillSheet';
import { OccurrenceList } from './OccurrenceList';

export function BillsScreen() {
  const [month, setMonth] = useState(() => monthOf(todayISO()));
  const [direction, setDirection] = useState<BillDirection>('pay');
  const [adding, setAdding] = useState(false);
  const query = useOccurrences(month);
  const items = (query.data ?? []).filter((o) => o.direction === direction);
  const open = sumCents(items.filter((o) => !o.paidOn).map((o) => o.amountCents));
  const done = sumCents(items.filter((o) => o.paidOn).map((o) => o.amountCents));
  const count = (paid: boolean) => {
    const total = items.filter((o) => Boolean(o.paidOn) === paid).length;
    return total === 1 ? '1 conta' : `${total} contas`;
  };
  const pay = direction === 'pay';

  return (
    <Screen title="Contas" actions={<Button label="Nova conta" onPress={() => setAdding(true)} />}>
      <Glass style={styles.filters}>
        <View style={styles.direction}>
          <Choice
            segmented
            options={[{ value: 'pay', label: 'A pagar' }, { value: 'receive', label: 'A receber' }]}
            value={direction}
            onChange={setDirection}
          />
        </View>
        <MonthSwitcher month={month} onChange={setMonth} />
      </Glass>
      <Status loading={query.isPending} error={query.error} onRetry={query.refetch} />
      {query.data ? (
        <View style={styles.stack}>
          <StatRow>
            <StatCard label={pay ? 'Falta pagar' : 'Falta receber'} value={formatBRL(open)} note={count(false)} icon="time" tone={open ? 'warn' : 'accent'} />
            <StatCard label={pay ? 'Já pago' : 'Já recebido'} value={formatBRL(done)} note={count(true)} icon="checkmark-circle" tone="paid" />
          </StatRow>
          <OccurrenceList items={items} empty="Nenhuma conta neste mês." />
        </View>
      ) : null}
      <Presence>{adding ? <BillSheet direction={direction} onClose={() => setAdding(false)} /> : null}</Presence>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: space.md, gap: space.md },
  direction: { minWidth: 230 },
  stack: { gap: space.lg },
});
