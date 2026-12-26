import type { InvoiceItem } from '@mywallet/contracts';
import { formatBRL, formatDateBR } from '@mywallet/domain';
import { api } from '../../lib/api';
import { useAction } from '../../lib/queries';
import { Button, ConfirmButton } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

/** Uma compra da fatura: mover de mês ou excluir. */
export function PurchaseSheet({ item, onClose }: { item: InvoiceItem; onClose(): void }) {
  const move = useAction((direction: -1 | 1) =>
    api(`/purchases/${item.purchaseId}/move`, { method: 'POST', body: { direction } }),
  );
  const remove = useAction(() => api(`/purchases/${item.purchaseId}`, { method: 'DELETE' }));
  const several = item.count > 1;

  return (
    <Sheet title={item.description} onClose={onClose} error={move.error?.message ?? remove.error?.message}>
      <Txt variant="hero">{formatBRL(item.amountCents)}</Txt>
      <Txt tone="muted">
        {(several ? `Parcela ${item.number} de ${item.count}. ` : '') + `Compra de ${formatDateBR(item.date)}.`}
      </Txt>
      <Button variant="secondary" label="Mover para a fatura anterior" busy={move.isPending} onPress={() => move.mutate(-1, { onSuccess: onClose })} />
      <Button variant="secondary" label="Mover para a próxima fatura" busy={move.isPending} onPress={() => move.mutate(1, { onSuccess: onClose })} />
      {several ? <Txt variant="caption" tone="muted">Mover e excluir valem para todas as parcelas.</Txt> : null}
      <ConfirmButton label="Excluir compra" confirmLabel="Toque de novo para excluir" onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })} />
    </Sheet>
  );
}
