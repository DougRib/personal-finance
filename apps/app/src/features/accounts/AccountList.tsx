import type { Account } from '@mywallet/contracts';
import { formatBRL } from '@mywallet/domain';
import { EmptyRow, Group, Row } from '../../ui/Group';
import { kindLabel } from './kinds';

export function AccountList({ title, accounts, onPress }: { title?: string; accounts: Account[]; onPress?(account: Account): void }) {
  return (
    <Group title={title}>
      {accounts.length === 0 ? <EmptyRow text="Nenhum banco cadastrado." /> : null}
      {accounts.map((account) => (
        <Row
          key={account.id}
          title={account.name}
          subtitle={account.isReserve ? 'Reserva, fora da sobra' : kindLabel(account.kind)}
          value={formatBRL(account.balanceCents)}
          valueTone={account.balanceCents < 0 ? 'late' : 'ink'}
          onPress={onPress && (() => onPress(account))}
        />
      ))}
    </Group>
  );
}
