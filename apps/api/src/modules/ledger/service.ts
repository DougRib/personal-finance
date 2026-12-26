import { randomUUID } from 'node:crypto';
import type { transactionInput, transactionQuery, transferInput } from '@mywallet/contracts';
import { signedAmount } from '@mywallet/domain';
import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database } from '../../db/database';
import { transactions } from '../../db/schema';
import { required } from '../../shared/errors';
import { findAccount } from '../accounts/repository';
import { checkCategory } from '../categories/repository';
import { listTransactions } from './repository';

export function ledgerService(database: Database) {
  return {
    list: (userId: string, { month, ...filter }: z.output<typeof transactionQuery>) =>
      database.scoped(userId, (tx) => listTransactions(tx, { from: month, to: month, ...filter })),

    create: (userId: string, input: z.output<typeof transactionInput>) =>
      database.scoped(userId, async (tx) => {
        await findAccount(tx, input.accountId);
        await checkCategory(tx, input.categoryId, input.kind);
        const values = { ...input, userId, amountCents: signedAmount(input.kind, input.amountCents) };
        return required(await tx.insert(transactions).values(values).returning({ id: transactions.id }));
      }),

    transfer: (userId: string, { fromAccountId, toAccountId, amountCents, date }: z.output<typeof transferInput>) =>
      database.scoped(userId, async (tx) => {
        const from = await findAccount(tx, fromAccountId);
        const to = await findAccount(tx, toAccountId);
        const shared = { userId, date, transferId: randomUUID(), method: 'pix' as const };
        await tx.insert(transactions).values([
          { ...shared, accountId: from.id, kind: 'transfer_out', amountCents: signedAmount('transfer_out', amountCents), description: `Para ${to.name}` },
          { ...shared, accountId: to.id, kind: 'transfer_in', amountCents: signedAmount('transfer_in', amountCents), description: `De ${from.name}` },
        ]);
      }),

    /** Apagar um lado da transferência apaga os dois. */
    remove: (userId: string, id: string) =>
      database.scoped(userId, async (tx) => {
        const row = required(await tx.select().from(transactions).where(eq(transactions.id, id)));
        await tx
          .delete(transactions)
          .where(row.transferId ? eq(transactions.transferId, row.transferId) : eq(transactions.id, id));
      }),
  };
}
