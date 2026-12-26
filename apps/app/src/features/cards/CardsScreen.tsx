import type { Card } from '@mywallet/contracts';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCards } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Screen, Status } from '../../ui/Screen';
import { Presence } from '../../ui/motion';
import { space } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { TransactionSheet } from '../transactions/TransactionSheet';
import { CardSheet } from './CardSheet';
import { CardSummary } from './CardSummary';
import { InvoicePanel } from './InvoicePanel';

export function CardsScreen() {
  const query = useCards();
  const [selected, setSelected] = useState('');
  const [sheet, setSheet] = useState<'new' | 'purchase' | Card | null>(null);
  const cards = query.data ?? [];
  const card = cards.find((c) => c.id === selected) ?? cards[0];
  const close = () => setSheet(null);

  return (
    <Screen
      title="Cartões"
      actions={
        <>
          <Button variant={card ? 'secondary' : 'primary'} label="Novo cartão" onPress={() => setSheet('new')} />
          {card ? <Button label="Nova compra" onPress={() => setSheet('purchase')} /> : null}
        </>
      }
    >
      <Status loading={query.isPending} error={query.error} onRetry={query.refetch} />
      {query.data && !card ? (
        <Txt tone="muted">Cadastre um cartão com o limite e os dias de fechamento e vencimento.</Txt>
      ) : null}
      {card ? (
        <View style={styles.stack}>
          {cards.length > 1 ? (
            <Choice options={cards.map((c) => ({ value: c.id, label: c.name }))} value={card.id} onChange={setSelected} />
          ) : null}
          <CardSummary card={card} onEdit={() => setSheet(card)} />
          {/* A chave recomeça o mês escolhido ao trocar de cartão. */}
          <InvoicePanel key={card.id} card={card} />
        </View>
      ) : null}
      <Presence>
        {sheet === 'purchase' && card ? (
          <TransactionSheet cardId={card.id} onClose={close} />
        ) : sheet && sheet !== 'purchase' ? (
          <CardSheet card={sheet === 'new' ? undefined : sheet} onClose={close} />
        ) : null}
      </Presence>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.lg },
});
