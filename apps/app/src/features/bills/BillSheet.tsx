import type { Bill, BillInput, BillPatch } from '@mywallet/contracts';
import { addMonths, monthOf, parseBRL, todayISO, type BillDirection, type Recurrence } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, amountText } from '../../lib/form';
import { useAction, useCategories } from '../../lib/queries';
import { ConfirmButton } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { FormCard } from '../../ui/FormCard';
import { MonthSwitcher } from '../../ui/MonthSwitcher';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';
import { categoryOptions } from '../transactions/categoryOptions';

/** Cadastro e edição de conta a pagar ou de entrada prevista. */
export function BillSheet({ bill, direction: initial = 'pay', onClose }: { bill?: Bill; direction?: BillDirection; onClose(): void }) {
  const categories = useCategories().data ?? [];
  const [direction, setDirection] = useState<BillDirection>(bill?.direction ?? initial);
  const [name, setName] = useState(bill?.name ?? '');
  const [amount, setAmount] = useState(bill ? amountText(bill.amountCents) : '');
  const [dueDay, setDueDay] = useState(bill ? String(bill.dueDay) : '');
  const [recurrence, setRecurrence] = useState<Recurrence>(bill?.recurrence ?? 'monthly');
  const [startMonth, setStartMonth] = useState(() => bill?.startMonth ?? monthOf(todayISO()));
  const [times, setTimes] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(bill?.categoryId ?? null);
  const [problem, setProblem] = useState<string | null>(null);

  const create = useAction((body: BillInput) => api('/bills', { method: 'POST', body }), 'Conta salva');
  const update = useAction((body: BillPatch) => api(`/bills/${bill!.id}?today=${todayISO()}`, { method: 'PATCH', body }), 'Conta salva');
  const remove = useAction(() => api(`/bills/${bill!.id}`, { method: 'DELETE' }), 'Conta excluída');
  const kind = direction === 'pay' ? 'expense' : 'income';

  function submit() {
    const amountCents = parseBRL(amount);
    const day = Number(dueDay);
    const count = times ? Number(times) : null;
    if (!name.trim()) return setProblem('Dê um nome à conta.');
    if (!amountCents) return setProblem(AMOUNT_HELP);
    if (!Number.isInteger(day) || day < 1 || day > 31) return setProblem('O dia do vencimento vai de 1 a 31.');
    if (count !== null && (!Number.isInteger(count) || count < 1 || count > 600)) return setProblem('Informe quantas vezes, de 1 a 600.');
    setProblem(null);
    if (bill) return update.mutate({ name, amountCents, dueDay: day, categoryId }, { onSuccess: onClose });
    const endMonth = recurrence === 'monthly' && count ? addMonths(startMonth, count - 1) : null;
    create.mutate({ direction, name, amountCents, dueDay: day, recurrence, startMonth, endMonth, categoryId }, { onSuccess: onClose });
  }

  return (
    <Sheet
      title={bill ? 'Editar conta' : direction === 'pay' ? 'Nova conta a pagar' : 'Nova entrada prevista'}
      icon="receipt"
      onClose={onClose}
      onSave={submit}
      busy={create.isPending || update.isPending}
      error={problem}
    >
      {bill ? null : (
        <Choice
          segmented
          options={[{ value: 'pay', label: 'A pagar' }, { value: 'receive', label: 'A receber' }]}
          value={direction}
          onChange={(value) => {
            setDirection(value);
            setCategoryId(null);
          }}
        />
      )}
      <Field amount label="Valor" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <FormCard>
        <Field label="Nome" value={name} onChangeText={setName} maxLength={60} placeholder={direction === 'pay' ? 'Aluguel' : 'Salário'} />
        <Field label={direction === 'pay' ? 'Dia do vencimento' : 'Dia do recebimento'} value={dueDay} onChangeText={setDueDay} keyboardType="number-pad" placeholder="5" maxLength={2} />
      </FormCard>
      {bill ? (
        <Txt variant="caption" tone="muted">A mudança vale para as contas em aberto deste mês em diante.</Txt>
      ) : (
        <FormCard>
          <Choice segmented label="Repete" options={[{ value: 'monthly', label: 'Todo mês' }, { value: 'once', label: 'Uma vez' }]} value={recurrence} onChange={setRecurrence} />
          <Txt variant="caption" tone="muted">{recurrence === 'once' ? 'Mês' : 'Primeiro mês'}</Txt>
          <MonthSwitcher month={startMonth} onChange={setStartMonth} />
          {recurrence === 'monthly' ? (
            <Field label="Quantas vezes (vazio = sem fim)" value={times} onChangeText={setTimes} keyboardType="number-pad" maxLength={3} />
          ) : null}
        </FormCard>
      )}
      <FormCard>
        <Choice label="Categoria" options={categoryOptions(categories, kind)} value={categoryId} onChange={setCategoryId} />
      </FormCard>
      {bill ? (
        <ConfirmButton label="Excluir conta" confirmLabel="Toque de novo para excluir" onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })} />
      ) : null}
    </Sheet>
  );
}
