import type { Occurrence } from '@mywallet/contracts';
import { formatBRL, formatDateBR, parseBRL } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, amountText } from '../../lib/form';
import { useAction, useBills, useCategories } from '../../lib/queries';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Details, Summary } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';
import { BillSheet } from './BillSheet';
import { statusBadge } from './status';

/** Detalhes de uma conta no mês: desfazer pagamento, mudar o valor ou editar. */
export function OccurrenceSheet({ occurrence, onClose }: { occurrence: Occurrence; onClose(): void }) {
  const bill = useBills().data?.find((b) => b.id === occurrence.billId);
  const categories = useCategories().data ?? [];
  const paid = occurrence.paidOn !== null;
  const [amount, setAmount] = useState(amountText(occurrence.amountCents));
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const undo = useAction(() => api(`/occurrences/${occurrence.id}/unpay`, { method: 'POST' }), 'Pagamento desfeito');
  const saveAmount = useAction(
    (amountCents: number) => api(`/occurrences/${occurrence.id}`, { method: 'PATCH', body: { amountCents } }),
    'Valor atualizado',
  );

  if (editing && bill) return <BillSheet bill={bill} onClose={onClose} />;

  function submit() {
    const cents = parseBRL(amount);
    if (!cents) return setProblem(AMOUNT_HELP);
    setProblem(null);
    saveAmount.mutate(cents, { onSuccess: onClose });
  }

  return (
    <Sheet title={occurrence.name} icon="receipt" onClose={onClose} onSave={paid ? undefined : submit} busy={saveAmount.isPending} error={problem}>
      <Summary value={paid ? formatBRL(occurrence.amountCents) : undefined}>
        <Badge {...statusBadge(occurrence)} />
      </Summary>
      {paid ? null : <Field amount label="Valor deste mês" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />}
      <Details
        items={[
          ['Vencimento', formatDateBR(occurrence.dueOn)],
          ['Categoria', categories.find((c) => c.id === occurrence.categoryId)?.name],
          ['Repete', occurrence.recurrence === 'monthly' ? 'Todo mês' : 'Uma vez'],
        ]}
      />
      {paid ? (
        <Button variant="secondary" icon="arrow-undo" label="Desfazer pagamento" busy={undo.isPending} onPress={() => undo.mutate(undefined, { onSuccess: onClose })} />
      ) : null}
      {bill ? <Button variant="plain" label="Editar ou excluir a conta" onPress={() => setEditing(true)} /> : null}
    </Sheet>
  );
}
