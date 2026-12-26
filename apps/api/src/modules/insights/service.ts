import type { Overview } from '@mywallet/contracts';
import {
  addMonths, cashflowByMonth, monthForecast, monthOf, monthsBetween, spendingByCategory, type ISODate,
} from '@mywallet/domain';
import type { Database } from '../../db/database';
import { listAccounts } from '../accounts/repository';
import { checkHorizon } from '../bills/limits';
import { listOccurrences } from '../bills/repository';
import { listTransactions } from '../ledger/repository';

export function overview(database: Database, userId: string, today: ISODate): Promise<Overview> {
  const month = monthOf(today);
  checkHorizon(month);
  const months = monthsBetween(addMonths(month, -5), month);

  return database.scoped(userId, async (tx) => {
    const occurrences = await listOccurrences(tx, userId, month, today);
    const transactions = await listTransactions(tx, { from: months[0]!, to: month });
    return {
      occurrences,
      forecast: monthForecast({
        accounts: await listAccounts(tx),
        occurrences: occurrences.map((o) => ({ ...o, paid: o.paidOn !== null })),
      }),
      cashflow: cashflowByMonth(
        transactions.map((t) => ({ ...t, occurredOn: t.date })),
        months,
      ),
      spending: spendingByCategory(
        transactions.map((t) => ({ ...t, occurredOn: t.date })),
        month,
      ),
    };
  });
}
