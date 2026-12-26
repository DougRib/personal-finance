import type { Card, CardInput } from '@mywallet/contracts';
import { parseBRL } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, amountText } from '../../lib/form';
import { useAction } from '../../lib/queries';
import { ConfirmButton } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { FieldRow, FormCard } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';

const dayOf = (text: string) => (/^\d{1,2}$/.test(text) && Number(text) >= 1 && Number(text) <= 31 ? Number(text) : null);

export function CardSheet({ card, onClose }: { card?: Card; onClose(): void }) {
  const [name, setName] = useState(card?.name ?? '');
  const [limit, setLimit] = useState(card ? amountText(card.limitCents) : '');
  const [closing, setClosing] = useState(card ? String(card.closingDay) : '');
  const [due, setDue] = useState(card ? String(card.dueDay) : '');
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction(
    (body: CardInput) => api(card ? `/cards/${card.id}` : '/cards', { method: card ? 'PATCH' : 'POST', body }),
    'Cartão salvo',
  );
  const remove = useAction(() => api(`/cards/${card!.id}`, { method: 'DELETE' }), 'Cartão excluído');

  function submit() {
    const limitCents = parseBRL(limit);
    const closingDay = dayOf(closing);
    const dueDay = dayOf(due);
    if (!name.trim()) return setProblem('Dê um nome ao cartão.');
    if (!limitCents) return setProblem(AMOUNT_HELP);
    if (!closingDay || !dueDay) return setProblem('Informe os dias de fechamento e vencimento, de 1 a 31.');
    setProblem(null);
    save.mutate({ name, limitCents, closingDay, dueDay }, { onSuccess: onClose });
  }

  return (
    <Sheet
      title={card ? 'Editar cartão' : 'Novo cartão'}
      icon="card"
      onClose={onClose}
      onSave={submit}
      busy={save.isPending}
      error={problem}
    >
      <Field amount label="Limite" value={limit} onChangeText={setLimit} keyboardType="decimal-pad" />
      <FormCard>
        <Field label="Nome" value={name} onChangeText={setName} maxLength={60} placeholder="Nubank" />
        <FieldRow>
          {[
            <Field key="closing" label="Dia do fechamento" value={closing} onChangeText={setClosing} keyboardType="number-pad" maxLength={2} />,
            <Field key="due" label="Dia do vencimento" value={due} onChangeText={setDue} keyboardType="number-pad" maxLength={2} />,
          ]}
        </FieldRow>
      </FormCard>
      {card ? (
        <ConfirmButton label="Excluir cartão" confirmLabel="Toque de novo para excluir" onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })} />
      ) : null}
    </Sheet>
  );
}
