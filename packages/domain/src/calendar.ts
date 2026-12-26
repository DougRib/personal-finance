/** Datas financeiras não têm hora nem fuso: 'AAAA-MM-DD' e 'AAAA-MM'. */
export type ISODate = string;
export type Month = string;

const pad = (n: number) => String(n).padStart(2, '0');
const lastDay = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function isValidISODate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return year >= 1900 && month >= 1 && month <= 12 && day >= 1 && day <= lastDay(year, month);
}

export const isValidMonth = (value: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

export const monthOf = (date: ISODate): Month => date.slice(0, 7);

export function addMonths(month: Month, amount: number): Month {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + amount;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function monthsBetween(from: Month, to: Month): Month[] {
  const months: Month[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) months.push(month);
  return months;
}

/** Vencimento no mês; dia 31 em mês curto cai no último dia. */
export function dueDateIn(month: Month, day: number): ISODate {
  const last = lastDay(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
  return `${month}-${pad(Math.min(Math.max(day, 1), last))}`;
}

/** Hoje no fuso do aparelho. */
export function todayISO(now: Date = new Date()): ISODate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function parseDateBR(text: string): ISODate | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const iso = `${match[3]}-${pad(Number(match[2]))}-${pad(Number(match[1]))}`;
  return isValidISODate(iso) ? iso : null;
}

export const formatDateBR = (date: ISODate): string => date.split('-').reverse().join('/');

const MONTH_NAMES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export const monthName = (month: Month): string => MONTH_NAMES[Number(month.slice(5, 7)) - 1] ?? '';

export const addDays = (date: ISODate, amount: number): ISODate =>
  new Date(Date.parse(date) + amount * 86_400_000).toISOString().slice(0, 10);
