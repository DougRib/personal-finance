import type { Transaction } from '@mywallet/contracts';
import { addMonths, type Month } from '@mywallet/domain';
import { and, desc, eq, gte, ilike, lt, type SQL } from 'drizzle-orm';
import type { Tx } from '../../db/database';
import { transactions } from '../../db/schema';

export interface TransactionFilter {
  from: Month;
  to: Month;
  q?: string;
  accountId?: string;
  categoryId?: string;
}

/** Lançamentos dos meses `from` a `to`, do mais recente para o mais antigo. */
export function listTransactions(tx: Tx, { from, to, q, accountId, categoryId }: TransactionFilter): Promise<Transaction[]> {
  const filters: (SQL | undefined)[] = [
    gte(transactions.date, `${from}-01`),
    lt(transactions.date, `${addMonths(to, 1)}-01`),
    // % e _ digitados na busca são texto, não curinga.
    q ? ilike(transactions.description, `%${q.replace(/[\\%_]/g, '\\$&')}%`) : undefined,
    accountId ? eq(transactions.accountId, accountId) : undefined,
    categoryId ? eq(transactions.categoryId, categoryId) : undefined,
  ];
  return tx
    .select({
      id: transactions.id,
      accountId: transactions.accountId,
      kind: transactions.kind,
      amountCents: transactions.amountCents,
      date: transactions.date,
      description: transactions.description,
      categoryId: transactions.categoryId,
      method: transactions.method,
      transferId: transactions.transferId,
      occurrenceId: transactions.occurrenceId,
      cardId: transactions.cardId,
    })
    .from(transactions)
    .where(and(...filters))
    .orderBy(desc(transactions.date), desc(transactions.createdAt));
}
