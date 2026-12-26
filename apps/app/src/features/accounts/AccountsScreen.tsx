import type { Account } from '@mywallet/contracts';
import { formatBRL, sumCents } from '@mywallet/domain';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAccounts } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Screen, Status } from '../../ui/Screen';
import { Presence } from '../../ui/motion';
import { StatCard, StatRow } from '../../ui/StatCard';
import { space } from '../../ui/theme';
import { AccountList } from './AccountList';
import { AccountSheet } from './AccountSheet';
import { TransferSheet } from './TransferSheet';

export function AccountsScreen() {
  const query = useAccounts();
  const [sheet, setSheet] = useState<'new' | 'transfer' | Account | null>(null);
  const accounts = query.data ?? [];
  const total = (reserve: boolean) => sumCents(accounts.filter((a) => a.isReserve === reserve).map((a) => a.balanceCents));
  const close = () => setSheet(null);

  return (
    <Screen
      title="Bancos"
      actions={
        <>
          {accounts.length > 1 ? <Button variant="secondary" label="Transferir" onPress={() => setSheet('transfer')} /> : null}
          <Button label="Novo banco" onPress={() => setSheet('new')} />
        </>
      }
    >
      <Status loading={query.isPending} error={query.error} onRetry={query.refetch} />
      {query.data ? (
        <View style={styles.stack}>
          <StatRow>
            <StatCard label="Disponível" value={formatBRL(total(false))} note="Entra na sobra do mês" icon="wallet" />
            <StatCard label="Reserva" value={formatBRL(total(true))} note="Fora da sobra" icon="shield-checkmark" />
          </StatRow>
          <AccountList accounts={accounts} onPress={setSheet} />
        </View>
      ) : null}
      <Presence>
        {sheet === 'transfer' ? (
          <TransferSheet onClose={close} />
        ) : sheet ? (
          <AccountSheet account={sheet === 'new' ? undefined : sheet} onClose={close} />
        ) : null}
      </Presence>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.lg },
});
