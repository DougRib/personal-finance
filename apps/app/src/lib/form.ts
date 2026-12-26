import { formatBRL, formatDateBR, todayISO, type Cents } from '@mywallet/domain';

/** Valor já gravado, no formato de digitação. */
export const amountText = (cents: Cents) => formatBRL(cents).replace(/R\$\u00a0/, '');
export const todayText = () => formatDateBR(todayISO());

export const AMOUNT_HELP = 'Informe um valor, por exemplo 99,90.';
export const DATE_HELP = 'Use a data no formato dd/mm/aaaa.';
