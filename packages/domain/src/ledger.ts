import { assertCents, sumCents, type Cents } from './money';

export type TransactionKind = 'income' | 'expense' | 'transfer_in' | 'transfer_out' | 'adjustment' | 'card_payment';
export type PaymentMethod = 'pix' | 'debit' | 'cash' | 'boleto' | 'other';

/** Entradas são positivas e saídas negativas; o ajuste já vem com sinal. */
export function signedAmount(kind: TransactionKind, cents: Cents): Cents {
  assertCents(cents);
  if (kind === 'adjustment') return cents;
  const outflow = kind === 'expense' || kind === 'transfer_out' || kind === 'card_payment';
  return outflow ? -Math.abs(cents) : Math.abs(cents);
}

export const balanceOf = (openingCents: Cents, transactions: readonly { amountCents: Cents }[]): Cents =>
  openingCents + sumCents(transactions.map((t) => t.amountCents));
