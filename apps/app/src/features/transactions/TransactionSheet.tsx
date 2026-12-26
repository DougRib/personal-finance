import type { TransactionInput } from '@mywallet/contracts';
import { parseBRL, parseDateBR, type PaymentMethod } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, DATE_HELP, todayText } from '../../lib/form';
import { useAccountChoice } from '../../lib/lastAccount';
import { useAction, useCategories } from '../../lib/queries';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';
import { METHODS } from './methods';

/** Lançamento rápido de um gasto ou de uma entrada. */
export function TransactionSheet({ onClose }: { onClose(): void }) {
  const account = useAccountChoice();
  const categories = useCategories().data ?? [];
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [date, setDate] = useState(todayText);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction((body: TransactionInput) => api('/transactions', { method: 'POST', body }));

  function submit() {
    const amountCents = parseBRL(amount);
    const iso = parseDateBR(date);
    if (!account.accountId) return setProblem('Cadastre um banco antes de lançar.');
    if (!amountCents) return setProblem(AMOUNT_HELP);
    if (!description.trim()) return setProblem('Descreva o lançamento.');
    if (!iso) return setProblem(DATE_HELP);
    setProblem(null);
    account.remember();
    save.mutate(
      { kind, accountId: account.accountId, amountCents, description, categoryId, method, date: iso },
      { onSuccess: onClose },
    );
  }

  return (
    <Sheet title="Novo lançamento" onClose={onClose} onSave={submit} busy={save.isPending} error={problem ?? save.error?.message}>
      <Choice
        options={[{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Entrada' }]}
        value={kind}
        onChange={(value) => {
          setKind(value);
          setCategoryId(null);
        }}
      />
      <Field label="Valor" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0,00" autoFocus />
      <Field label="Descrição" value={description} onChangeText={setDescription} maxLength={60} />
      <Choice label="Banco" options={account.options} value={account.accountId} onChange={account.select} />
      <Choice
        label="Categoria"
        options={[{ value: null, label: 'Sem categoria' }, ...categories.filter((c) => c.kind === kind).map((c) => ({ value: c.id as string | null, label: c.name }))]}
        value={categoryId}
        onChange={setCategoryId}
      />
      <Choice label="Forma" options={METHODS} value={method} onChange={setMethod} />
      <Field label="Data" value={date} onChangeText={setDate} placeholder="dd/mm/aaaa" />
    </Sheet>
  );
}
