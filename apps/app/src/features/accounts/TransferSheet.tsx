import { parseBRL, parseDateBR } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, DATE_HELP, todayText } from '../../lib/form';
import { useAccounts, useAction } from '../../lib/queries';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { FormCard } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';

export function TransferSheet({ onClose }: { onClose(): void }) {
  const accounts = useAccounts().data ?? [];
  const options = accounts.map((a) => ({ value: a.id, label: a.name }));
  const [from, setFrom] = useState(accounts[0]?.id ?? '');
  const [to, setTo] = useState(accounts[1]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayText);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction((body: object) => api('/transfers', { method: 'POST', body }), 'Transferência feita');

  function submit() {
    const amountCents = parseBRL(amount);
    const iso = parseDateBR(date);
    if (from === to) return setProblem('Escolha bancos diferentes.');
    if (!amountCents) return setProblem(AMOUNT_HELP);
    if (!iso) return setProblem(DATE_HELP);
    setProblem(null);
    save.mutate({ fromAccountId: from, toAccountId: to, amountCents, date: iso }, { onSuccess: onClose });
  }

  return (
    <Sheet title="Transferir" icon="swap-horizontal" onClose={onClose} onSave={submit} saveLabel="Transferir" busy={save.isPending} error={problem}>
      <Field amount label="Valor" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <FormCard>
        <Choice label="De" options={options} value={from} onChange={setFrom} />
        <Choice label="Para" options={options} value={to} onChange={setTo} />
        <Field label="Data" value={date} onChangeText={setDate} placeholder="dd/mm/aaaa" />
      </FormCard>
    </Sheet>
  );
}
