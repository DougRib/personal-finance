import { assertCents, sumCents, type Cents } from './money';

export type TransactionKind = 'income' | 'expense' | 'transfer_in' | 'transfer_out' | 'adjustment';
export type PaymentMethod = 'pix' | 'debit' | 'cash' | 'boleto' | 'other';

/** Entradas são positivas e saídas negativas; o ajuste já vem com sinal. */
export function signedAmount(kind: TransactionKind, cents: Cents): Cents {
  assertCents(cents);
  if (kind === 'adjustment') return cents;
  return kind === 'expense' || kind === 'transfer_out' ? -Math.abs(cents) : Math.abs(cents);
}

export const balanceOf = (openingCents: Cents, transactions: readonly { amountCents: Cents }[]): Cents =>
  openingCents + sumCents(transactions.map((t) => t.amountCents));
