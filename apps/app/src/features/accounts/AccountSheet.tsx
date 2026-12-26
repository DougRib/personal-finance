import type { Account, AccountKind } from '@mywallet/contracts';
import { parseBalance, todayISO } from '@mywallet/domain';
import { useState } from 'react';
import { api } from '../../lib/api';
import { AMOUNT_HELP, amountText } from '../../lib/form';
import { useAction } from '../../lib/queries';
import { ConfirmButton } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { FormCard } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';
import { ACCOUNT_KINDS } from './kinds';

/** Cria um banco, ou edita nome, reserva e saldo de um existente. */
export function AccountSheet({ account, onClose }: { account?: Account; onClose(): void }) {
  const [name, setName] = useState(account?.name ?? '');
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? 'checking');
  const [balance, setBalance] = useState(account ? amountText(account.balanceCents) : '');
  const [reserve, setReserve] = useState(account?.isReserve ?? false);
  const [problem, setProblem] = useState<string | null>(null);

  const save = useAction(async (cents: number) => {
    if (!account) {
      await api('/accounts', { method: 'POST', body: { name, kind, openingCents: cents, isReserve: reserve } });
      return;
    }
    await api(`/accounts/${account.id}`, { method: 'PATCH', body: { name, isReserve: reserve } });
    if (cents !== account.balanceCents) {
      await api(`/accounts/${account.id}/adjust`, { method: 'POST', body: { balanceCents: cents, date: todayISO() } });
    }
  }, 'Banco salvo');
  const remove = useAction(() => api(`/accounts/${account!.id}`, { method: 'DELETE' }), 'Banco excluído');

  function submit() {
    const cents = parseBalance(balance || '0');
    if (!name.trim()) return setProblem('Dê um nome ao banco.');
    if (cents === null) return setProblem(AMOUNT_HELP);
    setProblem(null);
    save.mutate(cents, { onSuccess: onClose });
  }

  return (
    <Sheet
      title={account ? 'Editar banco' : 'Novo banco'}
      icon="wallet"
      onClose={onClose}
      onSave={submit}
      busy={save.isPending}
      error={problem}
    >
      <Field amount label="Saldo atual" value={balance} onChangeText={setBalance} keyboardType="numbers-and-punctuation" />
      <FormCard>
        <Field label="Nome" value={name} onChangeText={setName} maxLength={60} placeholder="Nubank" />
        {account ? null : <Choice label="Tipo" options={ACCOUNT_KINDS} value={kind} onChange={setKind} />}
        <Choice
          segmented
          label="Conta na sobra do mês?"
          options={[{ value: 'no', label: 'Sim' }, { value: 'yes', label: 'Não, é reserva' }]}
          value={reserve ? 'yes' : 'no'}
          onChange={(value) => setReserve(value === 'yes')}
        />
      </FormCard>
      {account ? (
        <ConfirmButton label="Excluir banco" confirmLabel="Toque de novo para excluir" onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })} />
      ) : null}
    </Sheet>
  );
}
