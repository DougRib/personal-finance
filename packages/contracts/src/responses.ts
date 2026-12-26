import type {
  BillDirection,
  Cents,
  InvoiceStatus,
  ISODate,
  Month,
  MonthForecast,
  PaymentMethod,
  Recurrence,
  TransactionKind,
} from '@mywallet/domain';
import type { AccountKind, CategoryKind } from './inputs';

export interface User {
  id: string;
  email: string;
  /** Como a pessoa quer ser chamada. */
  name: string | null;
  totpEnabled: boolean;
}

export interface AuthResult {
  user: User;
  /** Só é devolvido para o app nativo; na web a sessão vai em cookie httpOnly. */
  token?: string;
}

export interface TotpSetup {
  secret: string;
  uri: string;
  qrCode: string;
}

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  openingCents: Cents;
  isReserve: boolean;
  balanceCents: Cents;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
}

export interface Transaction {
  id: string;
  accountId: string;
  kind: TransactionKind;
  /** Com sinal: saída é negativa. */
  amountCents: Cents;
  date: ISODate;
  description: string;
  categoryId: string | null;
  method: PaymentMethod;
  transferId: string | null;
  occurrenceId: string | null;
  /** Preenchido no pagamento de fatura. */
  cardId: string | null;
}

export interface Bill {
  id: string;
  direction: BillDirection;
  name: string;
  amountCents: Cents;
  categoryId: string | null;
  dueDay: number;
  recurrence: Recurrence;
  startMonth: Month;
  endMonth: Month | null;
}

export interface Occurrence {
  id: string;
  billId: string;
  name: string;
  direction: BillDirection;
  categoryId: string | null;
  recurrence: Recurrence;
  month: Month;
  dueOn: ISODate;
  /** Valor previsto; se paga, o valor realmente pago. */
  amountCents: Cents;
  paidOn: ISODate | null;
}

export interface Invoice {
  cardId: string;
  cardName: string;
  /** Mês do vencimento. */
  month: Month;
  closingOn: ISODate;
  dueOn: ISODate;
  totalCents: Cents;
  paidCents: Cents;
  status: InvoiceStatus;
}

export interface InvoiceItem {
  purchaseId: string;
  description: string;
  categoryId: string | null;
  /** Data da compra. */
  date: ISODate;
  number: number;
  count: number;
  amountCents: Cents;
}

export interface InvoiceDetail extends Invoice {
  items: InvoiceItem[];
}

export interface Card {
  id: string;
  name: string;
  limitCents: Cents;
  closingDay: number;
  dueDay: number;
  /** Parcelas ainda não pagas, inclusive as futuras. */
  usedCents: Cents;
  /** A fatura a mostrar primeiro: a mais antiga fechada sem pagar, ou a aberta. */
  focus: Invoice;
}

export interface Overview {
  forecast: MonthForecast;
  /** Contas do mês corrente mais as atrasadas de meses anteriores. */
  occurrences: Occurrence[];
  /** Faturas que vencem no mês mais as que ficaram para trás. */
  invoices: Invoice[];
  cashflow: { month: Month; incomeCents: Cents; expenseCents: Cents }[];
  spending: { categoryId: string | null; totalCents: Cents }[];
  /** Saldo somado de todos os bancos no fim de cada um dos últimos meses. */
  balanceHistory: { month: Month; balanceCents: Cents }[];
  /** Contas e parcelas já previstas para os próximos meses. */
  committed: { month: Month; billsCents: Cents; cardCents: Cents }[];
}
