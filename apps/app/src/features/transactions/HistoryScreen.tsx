import type { Transaction } from '@mywallet/contracts';
import { formatBRL, formatDateBR, monthOf, todayISO } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { useAccounts, useAction, useCategories, useTransactions } from '../../lib/queries';
import { Button, ConfirmButton } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { EmptyRow, Group, Row } from '../../ui/Group';
import { MonthSwitcher } from '../../ui/MonthSwitcher';
import { Screen, Status } from '../../ui/Screen';
import { Sheet } from '../../ui/Sheet';
import { Presence } from '../../ui/motion';
import { Txt } from '../../ui/Txt';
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
  const remove = useAction((id: string) => api(`/transactions/${id}`, { method: 'DELETE' }));

  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? '';
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name;
  const details = (t: Transaction) =>
    [formatDateBR(t.date), accountName(t.accountId), categoryName(t.categoryId)].filter(Boolean).join(', ');

  return (
    <Screen title="Histórico" actions={<Button label="Lançar" onPress={() => setAdding(true)} />}>
      <MonthSwitcher month={month} onChange={setMonth} />
      <Field label="Buscar" value={search} onChangeText={setSearch} placeholder="Nome do lançamento" />
      {accounts.length > 1 ? (
        <Choice
          options={[{ value: '', label: 'Todos os bancos' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))]}
          value={accountId}
          onChange={setAccountId}
        />
      ) : null}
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
        <Sheet title={open.description} onClose={() => setOpen(null)} error={remove.error?.message}>
          <Txt variant="hero">{formatBRL(open.amountCents)}</Txt>
          <Txt tone="muted">{details(open)}</Txt>
          {open.transferId ? <Txt tone="muted">Excluir remove os dois lados da transferência.</Txt> : null}
          {open.cardId ? <Txt tone="muted">Excluir desfaz este pagamento da fatura.</Txt> : null}
          {open.occurrenceId ? <Txt tone="muted">Excluir reabre a conta que este lançamento pagou.</Txt> : null}
          <ConfirmButton
            label="Excluir lançamento"
            confirmLabel="Toque de novo para excluir"
            onConfirm={() => remove.mutate(open.id, { onSuccess: () => setOpen(null) })}
          />
        </Sheet>
      ) : null}
      </Presence>
    </Screen>
  );
}
