import { formatBRL, monthName, monthOf, todayISO } from '@mywallet/domain';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useAccounts, useCategories, useOverview } from '../../lib/queries';
import { Button } from '../../ui/Button';
import { Screen, Status } from '../../ui/Screen';
import { space, WIDE } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { AccountList } from '../accounts/AccountList';
import { AccountSheet } from '../accounts/AccountSheet';
import { BillSheet } from '../bills/BillSheet';
import { InvoiceList } from '../cards/InvoiceList';
import { OccurrenceList } from '../bills/OccurrenceList';
import { TransactionSheet } from '../transactions/TransactionSheet';
import { CashflowChart } from './CashflowChart';
import { DueRuler } from './DueRuler';
import { SpendingChart } from './SpendingChart';

export function OverviewScreen() {
  const wide = useWindowDimensions().width >= WIDE;
  const overview = useOverview();
  const accounts = useAccounts();
  const categories = useCategories().data ?? [];
  const [sheet, setSheet] = useState<'account' | 'bill' | 'transaction' | null>(null);
  const close = () => setSheet(null);
  const data = overview.data;
  const open = data?.occurrences.filter((o) => !o.paidOn) ?? [];
  const toPay = open.filter((o) => o.direction === 'pay');
  const toReceive = open.filter((o) => o.direction === 'receive');
  const invoices = data?.invoices ?? [];
  const late = toPay.filter((o) => o.dueOn < todayISO()).length + invoices.filter((i) => i.status === 'late').length;
  const month = monthName(monthOf(todayISO()));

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

  const { forecast } = data;
  return (
    <Screen>
      {accounts.data.length === 0 ? (
        <View style={styles.block}>
          <Txt variant="title">Comece pelo seu dinheiro</Txt>
          <Txt tone="muted">Cadastre um banco e o saldo de hoje. Depois, as contas que você paga.</Txt>
          <View style={styles.actions}>
            <Button label="Cadastrar banco" onPress={() => setSheet('account')} />
          </View>
        </View>
      ) : (
        <View style={styles.block}>
          <Txt variant="title">{`Depois das contas de ${month}, sobram`}</Txt>
          <Txt variant="hero" tone={forecast.freeCents < 0 ? 'late' : 'ink'} testID="free">{formatBRL(forecast.freeCents)}</Txt>
          <Txt tone="muted">
            {`${formatBRL(forecast.availableCents)} em conta` +
              (forecast.toReceiveCents ? `, mais ${formatBRL(forecast.toReceiveCents)} a receber` : '') +
              `, menos ${formatBRL(forecast.toPayCents)} a pagar.`}
          </Txt>
          {late ? <Txt tone="late">{late === 1 ? '1 conta atrasada' : `${late} contas atrasadas`}</Txt> : null}
          <View style={styles.actions}>
            <Button label="Lançar gasto" onPress={() => setSheet('transaction')} />
            <Button variant="secondary" label="Nova conta" onPress={() => setSheet('bill')} />
          </View>
        </View>
      )}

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

      <View style={styles.charts}>
        <CashflowChart months={data.cashflow} />
        <SpendingChart spending={data.spending} categories={categories} />
      </View>

      {sheet === 'account' ? <AccountSheet onClose={close} /> : null}
      {sheet === 'bill' ? <BillSheet onClose={close} /> : null}
      {sheet === 'transaction' ? <TransactionSheet onClose={close} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  columns: { gap: space.xl },
  columnsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { gap: space.xl },
  main: { flex: 3 },
  aside: { flex: 2 },
  charts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl },
});
