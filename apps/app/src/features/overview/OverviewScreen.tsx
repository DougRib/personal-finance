import { monthOf, todayISO } from '@mywallet/domain';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useAccounts, useCategories, useOverview } from '../../lib/queries';
import { useSession } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Glass } from '../../ui/Glass';
import { Presence } from '../../ui/motion';
import { Screen, Status } from '../../ui/Screen';
import { space, WIDE } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { AccountList } from '../accounts/AccountList';
import { AccountSheet } from '../accounts/AccountSheet';
import { TransferSheet } from '../accounts/TransferSheet';
import { BillSheet } from '../bills/BillSheet';
import { OccurrenceList } from '../bills/OccurrenceList';
import { InvoiceList } from '../cards/InvoiceList';
import { TransactionSheet } from '../transactions/TransactionSheet';
import { BalanceChart } from './BalanceChart';
import { CashflowChart } from './CashflowChart';
import { CommittedChart } from './CommittedChart';
import { DueRuler } from './DueRuler';
import { Hero } from './Hero';
import { Shortcuts, type Shortcut } from './Shortcuts';
import { SpendingChart } from './SpendingChart';
import { StatTiles } from './StatTiles';
import { useAlerts } from './useAlerts';

const today = () => new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export function OverviewScreen() {
  const wide = useWindowDimensions().width >= WIDE;
  const name = useSession().user?.name?.split(' ')[0];
  const overview = useOverview();
  const accounts = useAccounts();
  const categories = useCategories().data ?? [];
  const alerts = useAlerts();
  const [sheet, setSheet] = useState<'account' | 'bill' | 'transaction' | 'transfer' | null>(null);
  const close = () => setSheet(null);
  const data = overview.data;

  if (!data || !accounts.data) {
    return (
      <Screen title="Início">
        <Status
          loading={overview.isPending || accounts.isPending}
          error={overview.error ?? accounts.error}
          onRetry={() => void Promise.all([overview.refetch(), accounts.refetch()])}
        />
      </Screen>
    );
  }

  const open = data.occurrences.filter((o) => !o.paidOn);
  const toPay = open.filter((o) => o.direction === 'pay');
  const toReceive = open.filter((o) => o.direction === 'receive');
  const { invoices } = data;
  const shortcuts: Shortcut[] = [
    { label: 'Lançar gasto', icon: 'add', onPress: () => setSheet('transaction') },
    { label: 'Nova conta', icon: 'receipt-outline', onPress: () => setSheet('bill') },
    ...(accounts.data.length > 1
      ? [{ label: 'Transferir', icon: 'swap-horizontal' as const, onPress: () => setSheet('transfer') }]
      : []),
    { label: 'Meus cartões', icon: 'card-outline', onPress: () => router.replace('/cards') },
    { label: 'Ver histórico', icon: 'time-outline', onPress: () => router.replace('/history') },
    { label: 'Meus bancos', icon: 'wallet-outline', onPress: () => router.replace('/accounts') },
  ];

  return (
    <Screen>
      <View>
        <Txt variant="title" accessibilityRole="header">{name ? `Olá, ${name}` : 'Olá'}</Txt>
        <Txt tone="muted">{today()}</Txt>
      </View>

      {accounts.data.length === 0 ? (
        <Glass style={styles.first}>
          <Txt variant="title">Comece pelo seu dinheiro</Txt>
          <Txt tone="muted">Cadastre um banco e o saldo de hoje. Depois, as contas que você paga.</Txt>
          <View style={styles.actions}>
            <Button label="Cadastrar banco" onPress={() => setSheet('account')} />
          </View>
        </Glass>
      ) : (
        <Hero
          forecast={data.forecast}
          month={monthOf(todayISO())}
          late={alerts.bills.late + alerts.invoices.late}
          soon={alerts.bills.soon + alerts.invoices.soon}
        />
      )}

      {accounts.data.length ? <Shortcuts items={shortcuts} /> : null}
      {accounts.data.length ? <StatTiles data={data} accounts={accounts.data} /> : null}

      <View style={styles.charts}>
        <CashflowChart months={data.cashflow} />
        <SpendingChart spending={data.spending} categories={categories} />
      </View>
      <View style={styles.charts}>
        <BalanceChart history={data.balanceHistory} />
        <CommittedChart months={data.committed} />
      </View>

      <DueRuler
        items={[
          ...data.occurrences.filter((o) => o.direction === 'pay').map((o) => ({ ...o, paid: o.paidOn !== null })),
          ...invoices.map((i) => ({
            id: `${i.cardId}-${i.month}`,
            name: `Fatura ${i.cardName}`,
            dueOn: i.dueOn,
            amountCents: i.totalCents,
            paid: i.status === 'paid',
          })),
        ]}
      />

      <View style={[styles.columns, wide && styles.columnsWide]}>
        <View style={[styles.column, wide && styles.main]}>
          {invoices.length ? <InvoiceList invoices={invoices} /> : null}
          <OccurrenceList title="Próximos vencimentos" items={toPay} empty="Nada em aberto para este mês." />
          {toReceive.length ? <OccurrenceList title="A receber" items={toReceive} empty="" /> : null}
        </View>
        <View style={[styles.column, wide && styles.aside]}>
          <AccountList title="Seu dinheiro" accounts={accounts.data} onPress={() => router.replace('/accounts')} />
        </View>
      </View>

      <Presence>
        {sheet === 'account' ? (
          <AccountSheet onClose={close} />
        ) : sheet === 'bill' ? (
          <BillSheet onClose={close} />
        ) : sheet === 'transaction' ? (
          <TransactionSheet onClose={close} />
        ) : sheet === 'transfer' ? (
          <TransferSheet onClose={close} />
        ) : null}
      </Presence>
    </Screen>
  );
}

const styles = StyleSheet.create({
  first: { padding: space.xl, gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  columns: { gap: space.xl },
  columnsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { gap: space.xl },
  main: { flex: 3 },
  aside: { flex: 2 },
  charts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
});
