/** Dinheiro é sempre um inteiro em centavos. Nenhum cálculo usa ponto flutuante. */
export type Cents = number;

/** R$ 1 bilhão: acima disso é erro de digitação. */
export const MAX_CENTS = 100_000_000_000;

export function assertCents(value: number): Cents {
  if (!Number.isSafeInteger(value)) throw new Error('Valor deve ser um inteiro em centavos');
  return value;
}

const BR = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;
const DOT_DECIMAL = /^\d+\.\d{1,2}$/;

function toCents(text: string): Cents | null {
  let whole: string;
  let fraction: string;
  if (BR.test(text)) {
    [whole = '', fraction = ''] = text.replaceAll('.', '').split(',');
  } else if (DOT_DECIMAL.test(text)) {
    [whole = '', fraction = ''] = text.split('.');
  } else {
    return null;
  }
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents <= MAX_CENTS ? cents : null;
}

const clean = (text: string) => text.replace(/R\$|\s/g, '');

/** Valor de um lançamento: sempre maior que zero. */
export function parseBRL(text: string): Cents | null {
  const cents = toCents(clean(text));
  return cents ? cents : null;
}

/** Saldo: aceita zero e negativo. */
export function parseBalance(text: string): Cents | null {
  const value = clean(text);
  const negative = value.startsWith('-');
  const cents = toCents(negative ? value.slice(1) : value);
  if (cents === null) return null;
  return negative && cents ? -cents : cents;
}

export function formatBRL(cents: Cents): string {
  const digits = String(Math.abs(assertCents(cents))).padStart(3, '0');
  const whole = digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cents < 0 ? '-' : ''}R$\u00a0${whole},${digits.slice(-2)}`;
}

export const sumCents = (values: readonly Cents[]): Cents => values.reduce((total, value) => total + value, 0);
