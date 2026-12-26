import { MAX_INSTALLMENTS, type PurchaseInput, type TransactionInput } from '@mywallet/contracts';
import {
  formatBRL, invoiceMonthFor, monthName, parseBRL, parseDateBR, splitInstallments, type PaymentMethod,
} from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, DATE_HELP, todayText } from '../../lib/form';
import { useAccountChoice } from '../../lib/lastAccount';
import { useAction, useCards, useCategories } from '../../lib/queries';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { FieldRow, FormCard } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';
import { categoryOptions } from './categoryOptions';
import { METHODS } from './methods';

const CARD = 'card:';
const whole = (text: string) => (/^\d{1,2}$/.test(text) ? Number(text) : null);

/** Lançamento rápido: gasto ou entrada num banco, ou compra num cartão. */
export function TransactionSheet({ cardId: initialCard, onClose }: { cardId?: string; onClose(): void }) {
  const account = useAccountChoice();
  const cards = useCards().data ?? [];
  const categories = useCategories().data ?? [];
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [cardId, setCardId] = useState<string | null>(initialCard ?? null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [date, setDate] = useState(todayText);
  const [count, setCount] = useState('1');
  const [paidBefore, setPaidBefore] = useState('0');
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction(
    ({ path, body }: { path: string; body: TransactionInput | PurchaseInput }) => api(path, { method: 'POST', body }),
    cardId && kind === 'expense' ? 'Compra registrada' : 'Lançamento salvo',
  );

  const card = kind === 'expense' ? cards.find((c) => c.id === cardId) : undefined;
  const sources = [
    ...account.options,
    ...(kind === 'expense' ? cards.map((c) => ({ value: CARD + c.id, label: `Cartão ${c.name}` })) : []),
  ];

  /** "10x de R$ 50,00, a primeira na fatura de março." */
  function preview() {
    const amountCents = parseBRL(amount);
    const iso = parseDateBR(date);
    const total = whole(count);
    if (!card || !iso) return null;
    const month = monthName(invoiceMonthFor(iso, card));
    if (!amountCents || !total || total < 2 || total > MAX_INSTALLMENTS || amountCents < total) {
      return `Entra na fatura de ${month}.`;
    }
    const parts = splitInstallments(amountCents, total);
    return `${total}x de ${formatBRL(parts.at(-1)!)}, a primeira na fatura de ${month}.`;
  }

  function submit() {
    const amountCents = parseBRL(amount);
    const iso = parseDateBR(date);
    const total = whole(count);
    const skipped = whole(paidBefore);
    if (!card && !account.accountId) return setProblem('Cadastre um banco antes de lançar.');
    if (!amountCents) return setProblem(AMOUNT_HELP);
    if (!description.trim()) return setProblem('Descreva o lançamento.');
    if (!iso) return setProblem(DATE_HELP);
    if (card) {
      if (!total || total > MAX_INSTALLMENTS || amountCents < total) {
        return setProblem(`Informe de 1 a ${MAX_INSTALLMENTS} parcelas.`);
      }
      if (total > 1 && (skipped === null || skipped >= total)) {
        return setProblem('As parcelas já pagas precisam ser menos que o total.');
      }
    }
    setProblem(null);
    if (card) {
      const body = { description, amountCents, date: iso, categoryId, installments: total!, paidBefore: total! > 1 ? skipped! : 0 };
      return save.mutate({ path: `/cards/${card.id}/purchases`, body }, { onSuccess: onClose });
    }
    account.remember();
    const body = { kind, accountId: account.accountId, amountCents, description, categoryId, method, date: iso };
    save.mutate({ path: '/transactions', body }, { onSuccess: onClose });
  }

  return (
    <Sheet
      title={initialCard ? 'Nova compra' : 'Novo lançamento'}
      icon={initialCard ? 'card' : 'add-circle'}
      onClose={onClose}
      onSave={submit}
      busy={save.isPending}
      error={problem}
    >
      {initialCard ? null : (
        <Choice
          segmented
          options={[{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Entrada' }]}
          value={kind}
          onChange={(value) => {
            setKind(value);
            setCategoryId(null);
          }}
        />
      )}
      <Field amount label={card ? 'Valor total' : 'Valor'} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" autoFocus />
      <FormCard>
        <Field label="Descrição" value={description} onChangeText={setDescription} maxLength={60} />
        <Field label={card ? 'Data da compra' : 'Data'} value={date} onChangeText={setDate} placeholder="dd/mm/aaaa" />
      </FormCard>
      <FormCard>
      <Choice
        label={kind === 'expense' ? 'Saiu de' : 'Entrou em'}
        options={sources}
        value={card ? CARD + card.id : account.accountId}
        onChange={(value) => {
          if (value.startsWith(CARD)) return setCardId(value.slice(CARD.length));
          setCardId(null);
          account.select(value);
        }}
      />
      {card ? (
        <>
          <FieldRow>
            {[
              <Field key="count" label="Parcelas" value={count} onChangeText={setCount} keyboardType="number-pad" maxLength={2} />,
              (whole(count) ?? 0) > 1 ? (
                <Field key="paid" label="Parcelas já pagas" value={paidBefore} onChangeText={setPaidBefore} keyboardType="number-pad" maxLength={2} />
              ) : null,
            ]}
          </FieldRow>
          {preview() ? <Txt variant="caption" tone="accent" testID="invoice-preview">{preview()}</Txt> : null}
        </>
      ) : (
        <Choice label="Forma" options={METHODS} value={method} onChange={setMethod} />
      )}
      </FormCard>
      <FormCard>
        <Choice label="Categoria" options={categoryOptions(categories, kind)} value={categoryId} onChange={setCategoryId} />
      </FormCard>
    </Sheet>
  );
}
