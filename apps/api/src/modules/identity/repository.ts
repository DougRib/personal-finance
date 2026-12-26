import { count, eq } from 'drizzle-orm';
import type { Database } from '../../db/database';
import { categories, users } from '../../db/schema';

export type UserRow = typeof users.$inferSelect;

const DEFAULT_CATEGORIES = {
  expense: ['Moradia', 'Mercado', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Serviços', 'Cartão', 'Educação', 'Outros'],
  income: ['Salário', 'Renda extra'],
} as const;

export async function countUsers({ root }: Database): Promise<number> {
  const [row] = await root.select({ total: count() }).from(users);
  return row?.total ?? 0;
}

export async function findByEmail({ root }: Database, email: string): Promise<UserRow | undefined> {
  const [user] = await root.select().from(users).where(eq(users.email, email));
  return user;
}

export async function findById({ root }: Database, id: string): Promise<UserRow | undefined> {
  const [user] = await root.select().from(users).where(eq(users.id, id));
  return user;
}

export async function insertUser({ root }: Database, email: string, passwordHash: string): Promise<UserRow> {
  return root.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({ email, passwordHash }).returning();
    const rows = Object.entries(DEFAULT_CATEGORIES).flatMap(([kind, names]) =>
      names.map((name) => ({ userId: user!.id, name, kind: kind as 'expense' | 'income' })),
    );
    await tx.insert(categories).values(rows);
    return user!;
  });
}

export const updateUser = ({ root }: Database, id: string, values: Partial<typeof users.$inferInsert>) =>
  root.update(users).set(values).where(eq(users.id, id));

export const deleteUser = ({ root }: Database, id: string) => root.delete(users).where(eq(users.id, id));
