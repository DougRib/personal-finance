import type { Invoice, PayInput } from '@mywallet/contracts';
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
import { Txt } from '../../ui/Txt';
import { METHODS } from '../transactions/methods';

export function InvoicePaySheet({ invoice, onClose }: { invoice: Invoice; onClose(): void }) {
  const account = useAccountChoice();
  const [amount, setAmount] = useState(amountText(invoice.totalCents - invoice.paidCents));
  const [date, setDate] = useState(todayText);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction(
    (body: PayInput) => api(`/cards/${invoice.cardId}/invoices/${invoice.month}/pay`, { method: 'POST', body }),
    'Pagamento registrado',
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
      title={`Pagar fatura ${invoice.cardName}`}
      icon="card"
      onClose={onClose}
      onSave={submit}
      saveLabel="Confirmar pagamento"
      busy={save.isPending}
      error={problem}
    >
      <Field amount label="Valor" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <Txt variant="caption" tone="muted">Pagando menos, o que sobrar continua nesta fatura. Juros não são calculados.</Txt>
      <FormCard>
        <Choice label="Saiu de" options={account.options} value={account.accountId} onChange={account.select} />
        <Choice label="Forma" options={METHODS} value={method} onChange={setMethod} />
        <Field label="Data" value={date} onChangeText={setDate} placeholder="dd/mm/aaaa" />
      </FormCard>
    </Sheet>
  );
}
