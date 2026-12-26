import type { Occurrence } from '@mywallet/contracts';
import { formatBRL, parseBRL } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, amountText } from '../../lib/form';
import { useAction, useBills } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';
import { BillSheet } from './BillSheet';
import { statusText } from './status';

/** Detalhes de uma conta no mês: desfazer pagamento, mudar o valor ou editar. */
export function OccurrenceSheet({ occurrence, onClose }: { occurrence: Occurrence; onClose(): void }) {
  const bill = useBills().data?.find((b) => b.id === occurrence.billId);
  const paid = occurrence.paidOn !== null;
  const [amount, setAmount] = useState(amountText(occurrence.amountCents));
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const undo = useAction(() => api(`/occurrences/${occurrence.id}/unpay`, { method: 'POST' }));
  const saveAmount = useAction((amountCents: number) =>
    api(`/occurrences/${occurrence.id}`, { method: 'PATCH', body: { amountCents } }),
  );

  if (editing && bill) return <BillSheet bill={bill} onClose={onClose} />;

  function submit() {
    const cents = parseBRL(amount);
    if (!cents) return setProblem(AMOUNT_HELP);
    setProblem(null);
    saveAmount.mutate(cents, { onSuccess: onClose });
  }

  const status = statusText(occurrence);
  return (
    <Sheet
      title={occurrence.name}
      onClose={onClose}
      onSave={paid ? undefined : submit}
      busy={saveAmount.isPending}
      error={problem ?? saveAmount.error?.message ?? undo.error?.message}
    >
      <Txt tone={status.tone}>{status.text}</Txt>
      {paid ? (
        <>
          <Txt variant="hero">{formatBRL(occurrence.amountCents)}</Txt>
          <Button variant="secondary" label="Desfazer pagamento" busy={undo.isPending} onPress={() => undo.mutate(undefined, { onSuccess: onClose })} />
        </>
      ) : (
        <Field label="Valor deste mês" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      )}
      {bill ? <Button variant="plain" label="Editar ou excluir a conta" onPress={() => setEditing(true)} /> : null}
    </Sheet>
  );
}
