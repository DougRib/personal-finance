import type { Card, InvoiceItem } from '@mywallet/contracts';
import { formatBRL, formatDateBR, type Month } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../../lib/api';
import { useAction, useCategories, useInvoice } from '../../lib/queries';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Glass } from '../../ui/Glass';
import { EmptyRow, Group, Row } from '../../ui/Group';
import { MonthSwitcher } from '../../ui/MonthSwitcher';
import { Status } from '../../ui/Screen';
import { Presence } from '../../ui/motion';
import { space } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { InvoicePaySheet } from './InvoicePaySheet';
import { PurchaseSheet } from './PurchaseSheet';
import { invoiceBadge } from './status';

/** Uma fatura do cartão, mês a mês. */
export function InvoicePanel({ card }: { card: Card }) {
  const [chosen, setChosen] = useState<Month | null>(null);
  const [paying, setPaying] = useState(false);
  const [open, setOpen] = useState<InvoiceItem | null>(null);
  const month = chosen ?? card.focus.month;
  const query = useInvoice(card.id, month);
  const categories = useCategories().data ?? [];
  const unpay = useAction(() => api(`/cards/${card.id}/invoices/${month}/unpay`, { method: 'POST' }), 'Pagamento desfeito');
  const invoice = query.data;

  const details = (item: InvoiceItem) =>
    [
      item.count > 1 ? `Parcela ${item.number} de ${item.count}` : null,
      formatDateBR(item.date),
      categories.find((c) => c.id === item.categoryId)?.name,
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <View style={styles.wrap}>
      <Glass style={styles.invoice}>
        <MonthSwitcher month={month} onChange={setChosen} />
        <Status loading={query.isPending} error={query.error} onRetry={query.refetch} />
        {invoice ? (
          <>
            <View style={styles.total}>
              <Txt variant="hero" testID="invoice-total">{formatBRL(invoice.totalCents)}</Txt>
              <View>
                <Badge {...invoiceBadge(invoice)} />
              </View>
            </View>
            <View style={styles.actions}>
              {invoice.totalCents > invoice.paidCents ? (
                <Button
                  label="Pagar fatura"
                  icon="checkmark-done"
                  onPress={() => {
                    // Sem isto, ao quitar, a tela pularia para a fatura seguinte.
                    setChosen(month);
                    setPaying(true);
                  }}
                />
              ) : null}
              {invoice.paidCents ? (
                <Button variant="secondary" label="Desfazer pagamento" busy={unpay.isPending} onPress={() => unpay.mutate()} />
              ) : null}
            </View>
          </>
        ) : null}
      </Glass>
      {invoice ? (
        <>
          <Group title="Compras">
            {invoice.items.length === 0 ? <EmptyRow text="Nenhuma compra nesta fatura." /> : null}
            {invoice.items.map((item) => (
              <Row
                key={item.purchaseId}
                title={item.description}
                subtitle={details(item)}
                value={formatBRL(item.amountCents)}
                onPress={() => setOpen(item)}
              />
            ))}
          </Group>
          <Presence>{paying ? <InvoicePaySheet invoice={invoice} onClose={() => setPaying(false)} /> : null}</Presence>
          <Presence>{open ? <PurchaseSheet item={open} onClose={() => setOpen(null)} /> : null}</Presence>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg },
  invoice: { padding: space.lg, gap: space.md, alignItems: 'center' },
  total: { gap: space.xs, alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
});
