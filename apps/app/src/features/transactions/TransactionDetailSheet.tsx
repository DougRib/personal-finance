import type { Transaction } from '@mywallet/contracts';
import { formatBRL, formatDateBR } from '@mywallet/domain';
import { api } from '../../lib/api';
import { useAction } from '../../lib/queries';
import { ConfirmButton } from '../../ui/Button';
import { Details, Summary } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

/** Um lançamento do histórico, com o que excluí-lo desfaz. */
export function TransactionDetailSheet({ transaction, account, category, onClose }: {
  transaction: Transaction;
  account: string;
  category?: string;
  onClose(): void;
}) {
  const remove = useAction(() => api(`/transactions/${transaction.id}`, { method: 'DELETE' }), 'Lançamento excluído');
  const effect = transaction.transferId
    ? 'Excluir remove os dois lados da transferência.'
    : transaction.cardId
      ? 'Excluir desfaz este pagamento da fatura.'
      : transaction.occurrenceId
        ? 'Excluir reabre a conta que este lançamento pagou.'
        : null;

  return (
    <Sheet title={transaction.description} icon="time" onClose={onClose}>
      <Summary value={formatBRL(transaction.amountCents)} />
      <Details items={[['Data', formatDateBR(transaction.date)], ['Banco', account], ['Categoria', category]]} />
      {effect ? <Txt variant="caption" tone="muted">{effect}</Txt> : null}
      <ConfirmButton label="Excluir lançamento" confirmLabel="Toque de novo para excluir" onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })} />
    </Sheet>
  );
}
