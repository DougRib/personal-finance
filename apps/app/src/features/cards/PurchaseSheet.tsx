import type { InvoiceItem } from '@mywallet/contracts';
import { formatBRL, formatDateBR } from '@mywallet/domain';
import { api } from '../../lib/api';
import { useAction, useCategories } from '../../lib/queries';
import { Badge } from '../../ui/Badge';
import { Button, ConfirmButton } from '../../ui/Button';
import { Details, Summary } from '../../ui/FormCard';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

/** Uma compra da fatura: mover de mês ou excluir. */
export function PurchaseSheet({ item, onClose }: { item: InvoiceItem; onClose(): void }) {
  const categories = useCategories().data ?? [];
  const move = useAction(
    (direction: -1 | 1) => api(`/purchases/${item.purchaseId}/move`, { method: 'POST', body: { direction } }),
    'Compra movida',
  );
  const remove = useAction(() => api(`/purchases/${item.purchaseId}`, { method: 'DELETE' }), 'Compra excluída');
  const several = item.count > 1;

  return (
    <Sheet title={item.description} icon="bag-handle" onClose={onClose}>
      <Summary value={formatBRL(item.amountCents)}>
        {several ? <Badge label={`Parcela ${item.number} de ${item.count}`} /> : null}
      </Summary>
      <Details
        items={[
          ['Data da compra', formatDateBR(item.date)],
          ['Categoria', categories.find((c) => c.id === item.categoryId)?.name],
        ]}
      />
      <Button variant="secondary" icon="arrow-back" label="Mover para a fatura anterior" busy={move.isPending} onPress={() => move.mutate(-1, { onSuccess: onClose })} />
      <Button variant="secondary" icon="arrow-forward" label="Mover para a próxima fatura" busy={move.isPending} onPress={() => move.mutate(1, { onSuccess: onClose })} />
      {several ? <Txt variant="caption" tone="muted">Mover e excluir valem para todas as parcelas.</Txt> : null}
      <ConfirmButton label="Excluir compra" confirmLabel="Toque de novo para excluir" onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })} />
    </Sheet>
  );
}
