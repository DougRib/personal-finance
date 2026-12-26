import { formatBRL, monthOf, sumCents, todayISO, type BillDirection } from '@mywallet/domain';
import { useState } from 'react';
import { useOccurrences } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { MonthSwitcher } from '../../ui/MonthSwitcher';
import { Screen, Status } from '../../ui/Screen';
import { Txt } from '../../ui/Txt';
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

  return (
    <Screen title="Contas" actions={<Button label="Nova conta" onPress={() => setAdding(true)} />}>
      <Choice
        options={[{ value: 'pay', label: 'A pagar' }, { value: 'receive', label: 'A receber' }]}
        value={direction}
        onChange={setDirection}
      />
      <MonthSwitcher month={month} onChange={setMonth} />
      <Status loading={query.isPending} error={query.error} onRetry={query.refetch} />
      {query.data ? (
        <>
          <Txt tone="muted">
            {direction === 'pay' ? `Falta ${formatBRL(open)}, pago ${formatBRL(done)}` : `Falta receber ${formatBRL(open)}, recebido ${formatBRL(done)}`}
          </Txt>
          <OccurrenceList items={items} empty="Nenhuma conta neste mês." />
        </>
      ) : null}
      <Presence>{adding ? <BillSheet direction={direction} onClose={() => setAdding(false)} /> : null}</Presence>
    </Screen>
  );
}
