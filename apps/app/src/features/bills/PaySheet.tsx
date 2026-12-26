import type { Occurrence, PayInput } from '@mywallet/contracts';
import { parseBRL, parseDateBR, type PaymentMethod } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, amountText, DATE_HELP, todayText } from '../../lib/form';
import { useAccountChoice } from '../../lib/lastAccount';
import { useAction } from '../../lib/queries';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { FormCard } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';
import { METHODS } from '../transactions/methods';

export function PaySheet({ occurrence, onClose }: { occurrence: Occurrence; onClose(): void }) {
  const receive = occurrence.direction === 'receive';
  const account = useAccountChoice();
  const [amount, setAmount] = useState(amountText(occurrence.amountCents));
  const [date, setDate] = useState(todayText);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction(
    (body: PayInput) => api(`/occurrences/${occurrence.id}/pay`, { method: 'POST', body }),
    receive ? 'Recebimento registrado' : 'Pagamento registrado',
  );

  function submit() {
    const amountCents = parseBRL(amount);
    const iso = parseDateBR(date);
    if (!account.accountId) return setProblem('Cadastre um banco antes de pagar.');
    if (!amountCents) return setProblem(AMOUNT_HELP);
    if (!iso) return setProblem(DATE_HELP);
    setProblem(null);
    account.remember();
    save.mutate({ accountId: account.accountId, amountCents, date: iso, method }, { onSuccess: onClose });
  }

  return (
    <Sheet
      title={`${receive ? 'Receber' : 'Pagar'} ${occurrence.name}`}
      icon="checkmark-done"
      onClose={onClose}
      onSave={submit}
      saveLabel={receive ? 'Confirmar recebimento' : 'Confirmar pagamento'}
      busy={save.isPending}
      error={problem}
    >
      <Field amount label="Valor" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <FormCard>
        <Choice label={receive ? 'Entrou em' : 'Saiu de'} options={account.options} value={account.accountId} onChange={account.select} />
        <Choice label="Forma" options={METHODS} value={method} onChange={setMethod} />
        <Field label="Data" value={date} onChangeText={setDate} placeholder="dd/mm/aaaa" />
      </FormCard>
    </Sheet>
  );
}
