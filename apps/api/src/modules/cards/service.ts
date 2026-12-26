import type { cardInput, cardPatch, payInput, purchaseInput } from '@mywallet/contracts';
import { addMonths, formatBRL, monthOf, planInstallments, signedAmount, type ISODate, type Month } from '@mywallet/domain';
import { and, count, eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database, Tx } from '../../db/database';
import { cards, installments, purchases, transactions } from '../../db/schema';
import { conflict, required } from '../../shared/errors';
import { findAccount } from '../accounts/repository';
import { checkHorizon } from '../bills/limits';
import { checkCategory } from '../categories/repository';
import { findCard, findPurchase, invoiceDetail, invoiceTotals, listCards, lockCard } from './repository';

const invoiceOf = async (tx: Tx, cardId: string, month: Month) =>
  (await invoiceTotals(tx)).find((t) => t.cardId === cardId && t.month === month) ?? { totalCents: 0, paidCents: 0 };

/**
 * Tira as parcelas de onde estão e, se `shift` for dado, as põe uma fatura adiante ou atrás.
 * Nenhuma fatura pode terminar paga a mais; se acontecer, a transação inteira é desfeita.
 */
async function relocate(tx: Tx, purchaseId: string, shift: -1 | 1 | null) {
  const purchase = await findPurchase(tx, purchaseId);
  await lockCard(tx, purchase.cardId);
  const rows = await tx.select().from(installments).where(eq(installments.purchaseId, purchaseId));
  if (shift === null) {
    await tx.delete(purchases).where(eq(purchases.id, purchaseId));
  } else {
    for (const row of rows) {
      await tx
        .update(installments)
        .set({ invoiceMonth: addMonths(row.invoiceMonth, shift) })
        .where(eq(installments.id, row.id));
    }
  }
  const overpaid = (await invoiceTotals(tx)).some((t) => t.cardId === purchase.cardId && t.paidCents > t.totalCents);
  if (overpaid) throw conflict('Esta compra está em uma fatura já paga. Desfaça o pagamento antes.');
}

export function cardService(database: Database) {
  return {
    list: (userId: string, today: ISODate) => database.scoped(userId, (tx) => listCards(tx, today)),

    create: (userId: string, input: z.output<typeof cardInput>) =>
      database.scoped(userId, async (tx) =>
        required(await tx.insert(cards).values({ ...input, userId }).returning({ id: cards.id })),
      ),

    update: (userId: string, id: string, patch: z.output<typeof cardPatch>) =>
      database.scoped(userId, async (tx) => {
        await findCard(tx, id);
        if (Object.keys(patch).length) await tx.update(cards).set(patch).where(eq(cards.id, id));
      }),

    remove: (userId: string, id: string) =>
      database.scoped(userId, async (tx) => {
        await lockCard(tx, id);
        const [used] = await tx.select({ total: count() }).from(purchases).where(eq(purchases.cardId, id));
        if (used?.total) throw conflict('Este cartão tem compras e não pode ser excluído.');
        await tx.delete(cards).where(eq(cards.id, id));
      }),

    invoice: (userId: string, id: string, month: Month, today: ISODate) =>
      database.scoped(userId, async (tx) => invoiceDetail(tx, await findCard(tx, id), month, today)),

    buy: (userId: string, cardId: string, input: z.output<typeof purchaseInput>) => {
      checkHorizon(monthOf(input.date));
      return database.scoped(userId, async (tx) => {
        const card = await findCard(tx, cardId);
        await checkCategory(tx, input.categoryId, 'expense');
        const { installments: total, paidBefore, amountCents, ...purchase } = input;
        const created = required(
          await tx
            .insert(purchases)
            .values({ ...purchase, userId, cardId, totalCents: amountCents, installmentCount: total })
            .returning({ id: purchases.id }),
        );
        const plan = planInstallments({ totalCents: amountCents, count: total, paidBefore, date: input.date }, card);
        await tx.insert(installments).values(plan.map((p) => ({ ...p, userId, purchaseId: created.id })));
        return created;
      });
    },

    move: (userId: string, purchaseId: string, direction: -1 | 1) =>
      database.scoped(userId, (tx) => relocate(tx, purchaseId, direction)),

    removePurchase: (userId: string, purchaseId: string) =>
      database.scoped(userId, (tx) => relocate(tx, purchaseId, null)),

    pay: (userId: string, cardId: string, month: Month, input: z.output<typeof payInput>) =>
      database.scoped(userId, async (tx) => {
        const card = await lockCard(tx, cardId);
        await findAccount(tx, input.accountId);
        const { totalCents, paidCents } = await invoiceOf(tx, cardId, month);
        const remaining = totalCents - paidCents;
        if (remaining <= 0) throw conflict('Não há o que pagar nesta fatura.');
        if (input.amountCents > remaining) throw conflict(`Faltam ${formatBRL(remaining)} nesta fatura.`);
        await tx.insert(transactions).values({
          userId,
          accountId: input.accountId,
          kind: 'card_payment',
          amountCents: signedAmount('card_payment', input.amountCents),
          date: input.date,
          method: input.method,
          description: `Fatura ${card.name}`,
          cardId,
          invoiceMonth: month,
        });
      }),

    unpay: (userId: string, cardId: string, month: Month) =>
      database.scoped(userId, async (tx) => {
        await lockCard(tx, cardId);
        await tx.delete(transactions).where(and(eq(transactions.cardId, cardId), eq(transactions.invoiceMonth, month)));
      }),
  };
}
