import type { Account } from '@mywallet/contracts';
import { asc, eq, sql } from 'drizzle-orm';
import type { Tx } from '../../db/database';
import { accounts, transactions } from '../../db/schema';
import { required } from '../../shared/errors';

export async function listAccounts(tx: Tx): Promise<Account[]> {
  return tx
    .select({
      id: accounts.id,
      name: accounts.name,
      kind: accounts.kind,
      openingCents: accounts.openingCents,
      isReserve: accounts.isReserve,
      balanceCents: sql<number>`${accounts.openingCents} + coalesce(sum(${transactions.amountCents}), 0)`.mapWith(Number),
    })
    .from(accounts)
    .leftJoin(transactions, eq(transactions.accountId, accounts.id))
    .groupBy(accounts.id)
    .orderBy(asc(accounts.createdAt), asc(accounts.name));
}

/** 404 quando não existe ou é de outro usuário (a RLS esconde a linha). */
export const findAccount = async (tx: Tx, id: string) =>
  required(await tx.select().from(accounts).where(eq(accounts.id, id)));
