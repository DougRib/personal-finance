import type { Overview } from '@mywallet/contracts';
import {
  addMonths, balanceHistory, cashflowByMonth, committedByMonth, monthForecast, monthOf, monthsBetween,
  spendingByCategory, sumCents, type ISODate,
} from '@mywallet/domain';
import type { Database } from '../../db/database';
import { listAccounts } from '../accounts/repository';
import { allInstallments, cardExpenses, dueInvoices } from '../cards/repository';
import { bills } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { checkHorizon } from '../bills/limits';
import { listOccurrences } from '../bills/repository';
import { listTransactions } from '../ledger/repository';

export function overview(database: Database, userId: string, today: ISODate): Promise<Overview> {
  const month = monthOf(today);
  checkHorizon(month);
  const months = monthsBetween(addMonths(month, -5), month);

  return database.scoped(userId, async (tx) => {
    const occurrences = await listOccurrences(tx, userId, month, today);
    // Inclui lançamentos com data futura: eles já estão no saldo atual.
    const transactions = await listTransactions(tx, { from: months[0]!, to: addMonths(month, 120) });
    const accounts = await listAccounts(tx);
    const invoices = await dueInvoices(tx, today);
    // No cartão, o gasto é a parcela, no mês da fatura. O pagamento da fatura não conta de novo.
    const flow = [
      ...transactions.map((t) => ({ ...t, occurredOn: t.date })),
      ...(await cardExpenses(tx, months[0]!, month)),
    ];
    return {
      occurrences,
      invoices,
      forecast: monthForecast({
        accounts,
        occurrences: [
          ...occurrences.map((o) => ({ ...o, paid: o.paidOn !== null })),
          ...invoices.map((i) => ({ direction: 'pay' as const, amountCents: i.totalCents - i.paidCents, paid: i.status === 'paid' })),
        ],
      }),
      cashflow: cashflowByMonth(flow, months),
      spending: spendingByCategory(flow, month),
      balanceHistory: balanceHistory(sumCents(accounts.map((a) => a.balanceCents)), transactions, months),
      committed: committedByMonth(
        await tx.select().from(bills).where(eq(bills.archived, false)),
        await allInstallments(tx),
        monthsBetween(addMonths(month, 1), addMonths(month, 6)),
      ),
    };
  });
}
