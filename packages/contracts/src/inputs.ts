import { isValidISODate, isValidMonth, MAX_CENTS } from '@mywallet/domain';
import { z } from 'zod';

const id = z.uuid();
const amountCents = z.int().min(1).max(MAX_CENTS);
const balanceCents = z.int().min(-MAX_CENTS).max(MAX_CENTS);
export const isoDate = z.string().refine(isValidISODate, 'Data inválida');
export const isoMonth = z.string().refine(isValidMonth, 'Mês inválido');
const name = z.string().trim().min(1).max(60);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const password = z.string().min(1).max(128);

export const PASSWORD_MIN = 12;

export const registerInput = z.object({ email, password: z.string().min(PASSWORD_MIN).max(128), name: name.optional() });
export const profileInput = z.object({ name });
export const loginInput = z.object({ email, password, code: z.string().trim().max(20).optional() });
export const totpEnableInput = z.object({ code: z.string().trim().min(6).max(8) });
export const passwordInput = z.object({ password });

export const accountKind = z.enum(['checking', 'savings', 'cash']);
export const accountInput = z.object({
  name,
  kind: accountKind,
  openingCents: balanceCents,
  isReserve: z.boolean().default(false),
});
export const accountPatch = z.object({ name, isReserve: z.boolean() }).partial();
export const adjustInput = z.object({ balanceCents, date: isoDate });

export const transferInput = z
  .object({ fromAccountId: id, toAccountId: id, amountCents, date: isoDate })
  .refine((v) => v.fromAccountId !== v.toAccountId, 'Escolha bancos diferentes');

export const paymentMethod = z.enum(['pix', 'debit', 'cash', 'boleto', 'other']);
export const transactionInput = z.object({
  kind: z.enum(['income', 'expense']),
  accountId: id,
  amountCents,
  date: isoDate,
  description: name,
  categoryId: id.nullable(),
  method: paymentMethod.default('pix'),
});
export const transactionQuery = z.object({
  month: isoMonth,
  q: z.string().trim().max(60).optional(),
  accountId: id.optional(),
  categoryId: id.optional(),
});

export const categoryKind = z.enum(['expense', 'income']);
export const categoryInput = z.object({ name, kind: categoryKind });

export const billDirection = z.enum(['pay', 'receive']);
export const billInput = z.object({
  direction: billDirection,
  name,
  amountCents,
  categoryId: id.nullable(),
  dueDay: z.int().min(1).max(31),
  recurrence: z.enum(['once', 'monthly']),
  startMonth: isoMonth,
  endMonth: isoMonth.nullable().default(null),
});
export const billPatch = z
  .object({ name, amountCents, categoryId: id.nullable(), dueDay: z.int().min(1).max(31) })
  .partial();

export const occurrenceQuery = z.object({ month: isoMonth, today: isoDate });
export const overviewQuery = z.object({ today: isoDate });
export const occurrencePatch = z.object({ amountCents });
export const payInput = z.object({ accountId: id, amountCents, date: isoDate, method: paymentMethod.default('pix') });

const cardDay = z.int().min(1).max(31);
export const cardInput = z.object({ name, limitCents: amountCents, closingDay: cardDay, dueDay: cardDay });
export const cardPatch = cardInput.partial();
export const MAX_INSTALLMENTS = 48;
export const purchaseInput = z
  .object({
    description: name,
    /** Valor total da compra, não da parcela. */
    amountCents,
    date: isoDate,
    categoryId: id.nullable(),
    installments: z.int().min(1).max(MAX_INSTALLMENTS).default(1),
    paidBefore: z.int().min(0).default(0),
  })
  .refine((v) => v.paidBefore < v.installments, 'Sobra pelo menos uma parcela')
  .refine((v) => v.amountCents >= v.installments, 'Valor menor que o número de parcelas');
export const movePurchaseInput = z.object({ direction: z.literal([-1, 1]) });
export const invoiceQuery = z.object({ today: isoDate });

export type CardInput = z.input<typeof cardInput>;
export type PurchaseInput = z.input<typeof purchaseInput>;
export type RegisterInput = z.input<typeof registerInput>;
export type LoginInput = z.input<typeof loginInput>;
export type AccountInput = z.input<typeof accountInput>;
export type AdjustInput = z.input<typeof adjustInput>;
export type TransferInput = z.input<typeof transferInput>;
export type TransactionInput = z.input<typeof transactionInput>;
export type BillInput = z.input<typeof billInput>;
export type BillPatch = z.input<typeof billPatch>;
export type PayInput = z.input<typeof payInput>;
export type CategoryInput = z.input<typeof categoryInput>;
export type AccountKind = z.infer<typeof accountKind>;
export type CategoryKind = z.infer<typeof categoryKind>;
