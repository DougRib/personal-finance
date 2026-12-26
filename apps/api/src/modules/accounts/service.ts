import type { accountInput, accountPatch, adjustInput } from '@mywallet/contracts';
import { count, eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database } from '../../db/database';
import { accounts, transactions } from '../../db/schema';
import { conflict, required } from '../../shared/errors';
import { findAccount, listAccounts } from './repository';

export function accountService(database: Database) {
  return {
    list: (userId: string) => database.scoped(userId, listAccounts),

    create: (userId: string, input: z.output<typeof accountInput>) =>
      database.scoped(userId, async (tx) =>
        required(await tx.insert(accounts).values({ ...input, userId }).returning({ id: accounts.id })),
      ),

    update: (userId: string, id: string, input: z.output<typeof accountPatch>) =>
      database.scoped(userId, async (tx) => {
        await findAccount(tx, id);
        if (Object.keys(input).length) await tx.update(accounts).set(input).where(eq(accounts.id, id));
      }),

    /** O saldo é calculado; ajustar é registrar a diferença. */
    adjust: (userId: string, id: string, { balanceCents, date }: z.output<typeof adjustInput>) =>
      database.scoped(userId, async (tx) => {
        await findAccount(tx, id);
        const current = (await listAccounts(tx)).find((a) => a.id === id)!.balanceCents;
        if (current === balanceCents) return;
        await tx.insert(transactions).values({
          userId,
          accountId: id,
          kind: 'adjustment',
          amountCents: balanceCents - current,
          date,
          description: 'Ajuste de saldo',
        });
      }),

    remove: (userId: string, id: string) =>
      database.scoped(userId, async (tx) => {
        await findAccount(tx, id);
        const [used] = await tx.select({ total: count() }).from(transactions).where(eq(transactions.accountId, id));
        if (used?.total) throw conflict('Este banco tem lançamentos e não pode ser excluído.');
        await tx.delete(accounts).where(eq(accounts.id, id));
      }),
  };
}
