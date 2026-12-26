import type { Occurrence } from '@mywallet/contracts';
import { formatBRL } from '@mywallet/domain';
import { useState } from 'react';
import { CheckButton } from '../../ui/CheckButton';
import { EmptyRow, Group, Row } from '../../ui/Group';
import { OccurrenceSheet } from './OccurrenceSheet';
import { PaySheet } from './PaySheet';
import { statusText } from './status';
import { Presence } from '../../ui/motion';
/** Contas com o círculo de pagar; tocar na linha abre os detalhes. */
export function OccurrenceList({ title, items, empty }: { title?: string; items: Occurrence[]; empty: string }) {
  const [paying, setPaying] = useState<Occurrence | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((o) => o.id === openId);

  return (
    <>
      <Group title={title}>
        {items.length === 0 ? <EmptyRow text={empty} /> : null}
        {items.map((o) => {
          const paid = o.paidOn !== null;
          const status = statusText(o);
          const action = o.direction === 'pay' ? 'Pagar' : 'Receber';
          return (
            <Row
              key={o.id}
              title={o.name}
              subtitle={status.text}
              subtitleTone={status.tone}
              value={formatBRL(o.amountCents)}
              onPress={() => setOpenId(o.id)}
              left={
                <CheckButton
                  checked={paid}
                  label={paid ? `Ver pagamento de ${o.name}` : `${action} ${o.name}`}
                  onPress={() => (paid ? setOpenId(o.id) : setPaying(o))}
                />
              }
            />
          );
        })}
      </Group>
      <Presence>{paying ? <PaySheet occurrence={paying} onClose={() => setPaying(null)} /> : null}</Presence>
      <Presence>{open ? <OccurrenceSheet occurrence={open} onClose={() => setOpenId(null)} /> : null}</Presence>
    </>
  );
}
