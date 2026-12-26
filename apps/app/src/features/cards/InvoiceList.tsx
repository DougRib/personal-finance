import type { Invoice } from '@mywallet/contracts';
import { formatBRL } from '@mywallet/domain';
import { router } from 'expo-router';
import { useState } from 'react';
import { Group, Row } from '../../ui/Group';
import { CheckButton } from '../../ui/CheckButton';
import { InvoicePaySheet } from './InvoicePaySheet';
import { invoiceText } from './status';
import { Presence } from '../../ui/motion';
/** Faturas no painel, com o mesmo círculo de pagar das contas. */
export function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const [paying, setPaying] = useState<Invoice | null>(null);
  const openCards = () => router.replace('/cards');

  return (
    <>
      <Group title="Faturas">
        {invoices.map((i) => {
          const paid = i.status === 'paid';
          const status = invoiceText(i);
          return (
            <Row
              key={`${i.cardId}-${i.month}`}
              title={`Fatura ${i.cardName}`}
              subtitle={status.text}
              subtitleTone={status.tone}
              value={formatBRL(paid ? i.totalCents : i.totalCents - i.paidCents)}
              onPress={openCards}
              left={
                <CheckButton
                  checked={paid}
                  label={paid ? `Ver fatura ${i.cardName}` : `Pagar fatura ${i.cardName}`}
                  onPress={() => (paid ? openCards() : setPaying(i))}
                />
              }
            />
          );
        })}
      </Group>
      <Presence>{paying ? <InvoicePaySheet invoice={paying} onClose={() => setPaying(null)} /> : null}</Presence>
    </>
  );
}
