import type { Card, Invoice, InvoiceDetail } from '@mywallet/contracts';
import {
  invoiceDates, invoiceMonthFor, invoiceStatus, monthOf, sumCents, type Cents, type ISODate, type Month,
} from '@mywallet/domain';
import { and, asc, between, eq, isNotNull, sql } from 'drizzle-orm';
import type { Tx } from '../../db/database';
import { cards, installments, purchases, transactions } from '../../db/schema';
import { required } from '../../shared/errors';

type CardRow = typeof cards.$inferSelect;

export const findCard = async (tx: Tx, id: string) => required(await tx.select().from(cards).where(eq(cards.id, id)));

/** Trava o cartão até o fim da transação: quem paga, exclui ou move espera a vez. */
export const lockCard = async (tx: Tx, id: string) =>
  required(await tx.select().from(cards).where(eq(cards.id, id)).for('update'));

export const findPurchase = async (tx: Tx, id: string) =>
  required(await tx.select().from(purchases).where(eq(purchases.id, id)));

const sum = (column: Parameters<typeof eq>[0]) => sql<number>`coalesce(sum(${column}), 0)`.mapWith(Number);

interface Totals {
  cardId: string;
  month: Month;
  totalCents: Cents;
  paidCents: Cents;
}

/** Total das parcelas e dos pagamentos de cada fatura que tem um dos dois. */
export async function invoiceTotals(tx: Tx): Promise<Totals[]> {
  const bought = await tx
    .select({ cardId: purchases.cardId, month: installments.invoiceMonth, cents: sum(installments.amountCents) })
    .from(installments)
    .innerJoin(purchases, eq(purchases.id, installments.purchaseId))
    .groupBy(purchases.cardId, installments.invoiceMonth);
  const paid = await tx
    .select({ cardId: transactions.cardId, month: transactions.invoiceMonth, cents: sum(transactions.amountCents) })
    .from(transactions)
    .where(isNotNull(transactions.cardId))
    .groupBy(transactions.cardId, transactions.invoiceMonth);

  const totals = new Map<string, Totals>();
  const entry = (cardId: string, month: Month) => {
    const key = `${cardId} ${month}`;
    const current = totals.get(key) ?? { cardId, month, totalCents: 0, paidCents: 0 };
    totals.set(key, current);
    return current;
  };
  for (const row of bought) entry(row.cardId, row.month).totalCents = row.cents;
  // O pagamento sai do banco com sinal negativo.
  for (const row of paid) entry(row.cardId!, row.month!).paidCents = -row.cents;
  return [...totals.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function toInvoice(card: CardRow, month: Month, totals: Totals | undefined, today: ISODate): Invoice {
  const totalCents = totals?.totalCents ?? 0;
  const paidCents = totals?.paidCents ?? 0;
  return {
    cardId: card.id,
    cardName: card.name,
    month,
    ...invoiceDates(month, card),
    totalCents,
    paidCents,
    status: invoiceStatus({ month, totalCents, paidCents }, card, today),
  };
}

const allCards = (tx: Tx) => tx.select().from(cards).orderBy(asc(cards.createdAt), asc(cards.name));

export async function listCards(tx: Tx, today: ISODate): Promise<Card[]> {
  const totals = await invoiceTotals(tx);
  return (await allCards(tx)).map((card) => {
    const own = totals.filter((t) => t.cardId === card.id);
    const open = invoiceMonthFor(today, card);
    const pending = own.find((t) => t.month < open && t.totalCents > t.paidCents);
    const focus = pending?.month ?? open;
    return {
      id: card.id,
      name: card.name,
      limitCents: card.limitCents,
      closingDay: card.closingDay,
      dueDay: card.dueDay,
      usedCents: sumCents(own.map((t) => t.totalCents - t.paidCents)),
      focus: toInvoice(card, focus, own.find((t) => t.month === focus), today),
    };
  });
}

/** Faturas com compras que vencem no mês corrente, mais as anteriores sem quitar. */
export async function dueInvoices(tx: Tx, today: ISODate): Promise<Invoice[]> {
  const month = monthOf(today);
  const totals = await invoiceTotals(tx);
  const byCard = new Map((await allCards(tx)).map((card) => [card.id, card]));
  return totals
    .filter((t) => t.totalCents > 0 && (t.month === month || (t.month < month && t.totalCents > t.paidCents)))
    .map((t) => toInvoice(byCard.get(t.cardId)!, t.month, t, today));
}

export async function invoiceDetail(tx: Tx, card: CardRow, month: Month, today: ISODate): Promise<InvoiceDetail> {
  const items = await tx
    .select({
      purchaseId: purchases.id,
      description: purchases.description,
      categoryId: purchases.categoryId,
      date: purchases.date,
      number: installments.number,
      count: purchases.installmentCount,
      amountCents: installments.amountCents,
    })
    .from(installments)
    .innerJoin(purchases, eq(purchases.id, installments.purchaseId))
    .where(and(eq(purchases.cardId, card.id), eq(installments.invoiceMonth, month)))
    .orderBy(asc(purchases.date), asc(purchases.createdAt));
  const totals = (await invoiceTotals(tx)).find((t) => t.cardId === card.id && t.month === month);
  return { ...toInvoice(card, month, totals, today), items };
}

export const allInstallments = (tx: Tx) =>
  tx.select({ invoiceMonth: installments.invoiceMonth, amountCents: installments.amountCents }).from(installments);

/** Parcelas como gasto do mês da fatura, para os gráficos. */
export async function cardExpenses(tx: Tx, from: Month, to: Month) {
  const rows = await tx
    .select({ month: installments.invoiceMonth, amountCents: installments.amountCents, categoryId: purchases.categoryId })
    .from(installments)
    .innerJoin(purchases, eq(purchases.id, installments.purchaseId))
    .where(between(installments.invoiceMonth, from, to));
  return rows.map(({ month, ...row }) => ({ ...row, kind: 'expense' as const, occurredOn: `${month}-01` }));
}
