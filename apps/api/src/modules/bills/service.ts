import type { Bill, billInput, billPatch, occurrencePatch, payInput } from '@mywallet/contracts';
import { dueDateIn, monthOf, signedAmount, type ISODate, type Month } from '@mywallet/domain';
import { and, asc, eq, gte, inArray, notExists, sql } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database, Tx } from '../../db/database';
import { bills, occurrences, transactions } from '../../db/schema';
import { conflict, isUniqueViolation, required } from '../../shared/errors';
import { findAccount } from '../accounts/repository';
import { checkCategory } from '../categories/repository';
import { checkHorizon } from './limits';
import { findBill, findOccurrence, listOccurrences } from './repository';

const categoryKindFor = { pay: 'expense', receive: 'income' } as const;

const unpaid = (tx: Tx) =>
  notExists(tx.select({ one: sql`1` }).from(transactions).where(eq(transactions.occurrenceId, occurrences.id)));

const paymentOf = async (tx: Tx, occurrenceId: string) =>
  (await tx.select({ id: transactions.id }).from(transactions).where(eq(transactions.occurrenceId, occurrenceId)))[0];

export function billService(database: Database) {
  return {
    list: (userId: string): Promise<Bill[]> =>
      database.scoped(userId, (tx) =>
        tx
          .select({
            id: bills.id,
            direction: bills.direction,
            name: bills.name,
            amountCents: bills.amountCents,
            categoryId: bills.categoryId,
            dueDay: bills.dueDay,
            recurrence: bills.recurrence,
            startMonth: bills.startMonth,
            endMonth: bills.endMonth,
          })
          .from(bills)
          .where(eq(bills.archived, false))
          .orderBy(asc(bills.dueDay), asc(bills.name)),
      ),

    create: (userId: string, input: z.output<typeof billInput>) => {
      checkHorizon(input.startMonth);
      return database.scoped(userId, async (tx) => {
        await checkCategory(tx, input.categoryId, categoryKindFor[input.direction]);
        return required(await tx.insert(bills).values({ ...input, userId }).returning({ id: bills.id }));
      });
    },

    /** Vale para as contas em aberto do mês corrente em diante; o passado não muda. */
    update: (userId: string, id: string, patch: z.output<typeof billPatch>, today: ISODate) =>
      database.scoped(userId, async (tx) => {
        const bill = await findBill(tx, id);
        await checkCategory(tx, patch.categoryId, categoryKindFor[bill.direction]);
        if (!Object.keys(patch).length) return;
        const updated = required(await tx.update(bills).set(patch).where(eq(bills.id, id)).returning());
        const open = await tx
          .select({ id: occurrences.id, month: occurrences.month })
          .from(occurrences)
          .where(and(eq(occurrences.billId, id), gte(occurrences.month, monthOf(today)), unpaid(tx)));
        for (const occurrence of open) {
          await tx
            .update(occurrences)
            .set({ amountCents: updated.amountCents, dueOn: dueDateIn(occurrence.month, updated.dueDay) })
            .where(eq(occurrences.id, occurrence.id));
        }
      }),

    /** Remove o que está em aberto e preserva o que já foi pago. */
    remove: (userId: string, id: string) =>
      database.scoped(userId, async (tx) => {
        await findBill(tx, id);
        const open = await tx
          .select({ id: occurrences.id })
          .from(occurrences)
          .where(and(eq(occurrences.billId, id), unpaid(tx)));
        if (open.length) {
          await tx.delete(occurrences).where(inArray(occurrences.id, open.map((o) => o.id)));
        }
        const [paid] = await tx.select({ id: occurrences.id }).from(occurrences).where(eq(occurrences.billId, id)).limit(1);
        if (paid) await tx.update(bills).set({ archived: true }).where(eq(bills.id, id));
        else await tx.delete(bills).where(eq(bills.id, id));
      }),

    occurrences: (userId: string, month: Month, today: ISODate) => {
      checkHorizon(month);
      checkHorizon(monthOf(today));
      return database.scoped(userId, (tx) => listOccurrences(tx, userId, month, today));
    },

    setAmount: (userId: string, id: string, { amountCents }: z.output<typeof occurrencePatch>) =>
      database.scoped(userId, async (tx) => {
        await findOccurrence(tx, id);
        if (await paymentOf(tx, id)) throw conflict('Desfaça o pagamento antes de mudar o valor.');
        await tx.update(occurrences).set({ amountCents }).where(eq(occurrences.id, id));
      }),

    async pay(userId: string, id: string, input: z.output<typeof payInput>) {
      try {
        await database.scoped(userId, async (tx) => {
          const { bill } = await findOccurrence(tx, id);
          await findAccount(tx, input.accountId);
          if (await paymentOf(tx, id)) throw conflict('Esta conta já está paga.');
          const kind = categoryKindFor[bill.direction];
          await tx.insert(transactions).values({
            userId,
            accountId: input.accountId,
            kind,
            amountCents: signedAmount(kind, input.amountCents),
            date: input.date,
            method: input.method,
            description: bill.name,
            categoryId: bill.categoryId,
            occurrenceId: id,
          });
        });
      } catch (error) {
        if (isUniqueViolation(error)) throw conflict('Esta conta já está paga.');
        throw error;
      }
    },

    unpay: (userId: string, id: string) =>
      database.scoped(userId, async (tx) => {
        await findOccurrence(tx, id);
        await tx.delete(transactions).where(eq(transactions.occurrenceId, id));
      }),
  };
}
