import type { Transaction } from '@mywallet/contracts';
import { formatBRL, formatDateBR, monthOf, todayISO } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAccounts, useCategories, useTransactions } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { Glass } from '../../ui/Glass';
import { EmptyRow, Group, Row } from '../../ui/Group';
import { MonthSwitcher } from '../../ui/MonthSwitcher';
import { Screen, Status } from '../../ui/Screen';
import { Presence } from '../../ui/motion';
import { space } from '../../ui/theme';
import { TransactionDetailSheet } from './TransactionDetailSheet';
import { TransactionSheet } from './TransactionSheet';

export function HistoryScreen() {
  const [month, setMonth] = useState(() => monthOf(todayISO()));
  const [search, setSearch] = useState('');
  const [accountId, setAccountId] = useState('');
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Transaction | null>(null);
  const accounts = useAccounts().data ?? [];
  const categories = useCategories().data ?? [];
  const query = useTransactions({ month, q: search.trim(), accountId });

  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? '';
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name;
  const details = (t: Transaction) =>
    [formatDateBR(t.date), accountName(t.accountId), categoryName(t.categoryId)].filter(Boolean).join(', ');

  return (
    <Screen title="Histórico" actions={<Button label="Lançar" onPress={() => setAdding(true)} />}>
      <Glass style={styles.filters}>
        <View style={styles.month}>
          <MonthSwitcher month={month} onChange={setMonth} />
        </View>
        <Field label="Buscar" value={search} onChangeText={setSearch} placeholder="Nome do lançamento" />
        {accounts.length > 1 ? (
          <Choice
            options={[{ value: '', label: 'Todos os bancos' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))]}
            value={accountId}
            onChange={setAccountId}
          />
        ) : null}
      </Glass>
      <Status loading={query.isPending} error={query.error} onRetry={query.refetch} />
      {query.data ? (
        <Group>
          {query.data.length === 0 ? <EmptyRow text="Nada lançado neste filtro." /> : null}
          {query.data.map((t) => (
            <Row
              key={t.id}
              title={t.description}
              subtitle={details(t)}
              value={formatBRL(t.amountCents)}
              valueTone={t.amountCents > 0 ? 'paid' : 'ink'}
              onPress={() => setOpen(t)}
            />
          ))}
        </Group>
      ) : null}
      <Presence>{adding ? <TransactionSheet onClose={() => setAdding(false)} /> : null}</Presence>
      <Presence>
        {open ? (
          <TransactionDetailSheet
            transaction={open}
            account={accountName(open.accountId)}
            category={categoryName(open.categoryId)}
            onClose={() => setOpen(null)}
          />
        ) : null}
      </Presence>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { padding: space.lg, gap: space.md },
  month: { alignItems: 'center' },
});
