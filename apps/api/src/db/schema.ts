import { sql } from 'drizzle-orm';
import {
  bigint, boolean, check, date, foreignKey, index, integer, pgTable, text, timestamp, unique, uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().defaultRandom();
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const cents = (name: string) => bigint(name, { mode: 'number' });

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  totpSecret: text('totp_secret'),
  totpEnabled: boolean('totp_enabled').notNull().default(false),
  /** Intervalo de 30 s do último código aceito: o mesmo código não vale de novo. */
  totpLastStep: integer('totp_last_step'),
  recoveryHashes: text('recovery_hashes').array().notNull().default(sql`'{}'::text[]`),
  createdAt: createdAt(),
});

/** Todo dado pertence a um usuário; excluir o usuário apaga tudo. */
const owner = () => uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' });

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: owner(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const accounts = pgTable(
  'accounts',
  {
    id: id(),
    userId: owner(),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['checking', 'savings', 'cash'] }).notNull(),
    openingCents: cents('opening_cents').notNull(),
    isReserve: boolean('is_reserve').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [unique('accounts_owner').on(t.id, t.userId)],
);

export const categories = pgTable(
  'categories',
  {
    id: id(),
    userId: owner(),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['expense', 'income'] }).notNull(),
  },
  (t) => [unique('categories_owner').on(t.id, t.userId), unique('categories_name').on(t.userId, t.kind, t.name)],
);

export const bills = pgTable(
  'bills',
  {
    id: id(),
    userId: owner(),
    direction: text('direction', { enum: ['pay', 'receive'] }).notNull(),
    name: text('name').notNull(),
    amountCents: cents('amount_cents').notNull(),
    categoryId: uuid('category_id'),
    dueDay: integer('due_day').notNull(),
    recurrence: text('recurrence', { enum: ['once', 'monthly'] }).notNull(),
    startMonth: text('start_month').notNull(),
    endMonth: text('end_month'),
    /** Excluída pelo usuário, mas com pagamentos no histórico. */
    archived: boolean('archived').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    unique('bills_owner').on(t.id, t.userId),
    foreignKey({ columns: [t.categoryId, t.userId], foreignColumns: [categories.id, categories.userId] }),
    check('bills_due_day', sql`${t.dueDay} between 1 and 31`),
    check('bills_amount', sql`${t.amountCents} > 0`),
  ],
);

export const occurrences = pgTable(
  'bill_occurrences',
  {
    id: id(),
    userId: owner(),
    billId: uuid('bill_id').notNull(),
    month: text('month').notNull(),
    dueOn: date('due_on').notNull(),
    amountCents: cents('amount_cents').notNull(),
  },
  (t) => [
    unique('occurrences_owner').on(t.id, t.userId),
    unique('occurrences_month').on(t.billId, t.month),
    foreignKey({ columns: [t.billId, t.userId], foreignColumns: [bills.id, bills.userId] }).onDelete('cascade'),
  ],
);

export const transactions = pgTable(
  'transactions',
  {
    id: id(),
    userId: owner(),
    accountId: uuid('account_id').notNull(),
    kind: text('kind', { enum: ['income', 'expense', 'transfer_in', 'transfer_out', 'adjustment'] }).notNull(),
    amountCents: cents('amount_cents').notNull(),
    date: date('date').notNull(),
    description: text('description').notNull(),
    categoryId: uuid('category_id'),
    method: text('method', { enum: ['pix', 'debit', 'cash', 'boleto', 'other'] }).notNull().default('other'),
    transferId: uuid('transfer_id'),
    /** Único: uma conta não pode ser paga duas vezes. */
    occurrenceId: uuid('occurrence_id').unique(),
    createdAt: createdAt(),
  },
  (t) => [
    index('transactions_user_date').on(t.userId, t.date),
    index('transactions_account').on(t.accountId),
    foreignKey({ columns: [t.accountId, t.userId], foreignColumns: [accounts.id, accounts.userId] }),
    foreignKey({ columns: [t.categoryId, t.userId], foreignColumns: [categories.id, categories.userId] }),
    foreignKey({ columns: [t.occurrenceId, t.userId], foreignColumns: [occurrences.id, occurrences.userId] }),
  ],
);
