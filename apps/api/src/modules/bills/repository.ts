import type { Occurrence } from '@mywallet/contracts';
import { dueDateIn, monthOf, occurrenceMonths, type ISODate, type Month } from '@mywallet/domain';
import { and, asc, eq, isNull, lt, or } from 'drizzle-orm';
import type { Tx } from '../../db/database';
import { bills, occurrences, transactions } from '../../db/schema';
import { required } from '../../shared/errors';

export const findBill = async (tx: Tx, id: string) => required(await tx.select().from(bills).where(eq(bills.id, id)));

export const findOccurrence = async (tx: Tx, id: string) =>
  required(
    await tx
      .select({ occurrence: occurrences, bill: bills })
      .from(occurrences)
      .innerJoin(bills, eq(bills.id, occurrences.billId))
      .where(eq(occurrences.id, id)),
  );

/** Cria as ocorrências que faltam até `upTo`; repetir a chamada não duplica. */
export async function materialize(tx: Tx, userId: string, upTo: Month) {
  const active = await tx.select().from(bills).where(eq(bills.archived, false));
  const rows = active.flatMap((bill) =>
    occurrenceMonths(bill, upTo).map((month) => ({
      userId,
      billId: bill.id,
      month,
      dueOn: dueDateIn(month, bill.dueDay),
      amountCents: bill.amountCents,
    })),
  );
  if (rows.length) await tx.insert(occurrences).values(rows).onConflictDoNothing();
}

/** Contas do mês; no mês corrente, também as atrasadas de meses anteriores. */
export async function listOccurrences(tx: Tx, userId: string, month: Month, today: ISODate): Promise<Occurrence[]> {
  const current = monthOf(today);
  await materialize(tx, userId, month > current ? month : current);

  const overdue = month === current ? and(lt(occurrences.month, month), isNull(transactions.id)) : undefined;
  const rows = await tx
    .select({
      id: occurrences.id,
      billId: bills.id,
      name: bills.name,
      direction: bills.direction,
      categoryId: bills.categoryId,
      recurrence: bills.recurrence,
      month: occurrences.month,
      dueOn: occurrences.dueOn,
      planned: occurrences.amountCents,
      paid: transactions.amountCents,
      paidOn: transactions.date,
    })
    .from(occurrences)
    .innerJoin(bills, eq(bills.id, occurrences.billId))
    .leftJoin(transactions, eq(transactions.occurrenceId, occurrences.id))
    .where(or(eq(occurrences.month, month), overdue))
    .orderBy(asc(occurrences.dueOn), asc(bills.name));

  return rows.map(({ planned, paid, ...row }) => ({ ...row, amountCents: paid === null ? planned : Math.abs(paid) }));
}
