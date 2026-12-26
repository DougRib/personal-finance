import type { Account } from '@mywallet/contracts';
import { formatBRL, sumCents } from '@mywallet/domain';
import { useState } from 'react';
import { useAccounts } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Screen, Status } from '../../ui/Screen';
import { Presence } from '../../ui/motion';
import { Txt } from '../../ui/Txt';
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
        <>
          <Txt tone="muted">{`Disponível ${formatBRL(total(false))}, reserva ${formatBRL(total(true))}`}</Txt>
          <AccountList accounts={accounts} onPress={setSheet} />
        </>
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
