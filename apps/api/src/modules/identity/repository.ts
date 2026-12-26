import { and, count, eq, isNull, lt, or, sql } from 'drizzle-orm';
import type { Database } from '../../db/database';
import { categories, users } from '../../db/schema';

export type UserRow = typeof users.$inferSelect;

const DEFAULT_CATEGORIES = {
  expense: ['Moradia', 'Mercado', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Serviços', 'Cartão', 'Educação', 'Outros'],
  income: ['Salário', 'Renda extra'],
} as const;

export async function findByEmail({ root }: Database, email: string): Promise<UserRow | undefined> {
  const [user] = await root.select().from(users).where(eq(users.email, email));
  return user;
}

export async function findById({ root }: Database, id: string): Promise<UserRow | undefined> {
  const [user] = await root.select().from(users).where(eq(users.id, id));
  return user;
}

/** Cria o usuário. Com `onlyFirst`, devolve null se já houver alguém. */
export async function insertUser(
  { root }: Database,
  email: string,
  passwordHash: string,
  { onlyFirst, name }: { onlyFirst: boolean; name?: string },
): Promise<UserRow | null> {
  return root.transaction(async (tx) => {
    if (onlyFirst) {
      // A trava impede que dois cadastros simultâneos vejam a tabela vazia.
      await tx.execute(sql`select pg_advisory_xact_lock(1)`);
      const [row] = await tx.select({ total: count() }).from(users);
      if (row?.total) return null;
    }
    const [user] = await tx.insert(users).values({ email, passwordHash, name }).returning();
    const rows = Object.entries(DEFAULT_CATEGORIES).flatMap(([kind, names]) =>
      names.map((name) => ({ userId: user!.id, name, kind: kind as 'expense' | 'income' })),
    );
    await tx.insert(categories).values(rows);
    return user!;
  });
}

export const updateUser = ({ root }: Database, id: string, values: Partial<typeof users.$inferInsert>) =>
  root.update(users).set(values).where(eq(users.id, id));

/*
 * Os dois consumos abaixo são um único UPDATE com condição: entre pedidos
 * simultâneos com o mesmo código, o banco deixa passar apenas um.
 */

/** Aceita o código do autenticador só se for mais novo que o último aceito. */
export async function claimTotpStep({ root }: Database, id: string, step: number): Promise<boolean> {
  const rows = await root
    .update(users)
    .set({ totpLastStep: step })
    .where(and(eq(users.id, id), or(isNull(users.totpLastStep), lt(users.totpLastStep, step))))
    .returning({ id: users.id });
  return rows.length === 1;
}

export async function consumeRecoveryCode({ root }: Database, id: string, hash: string): Promise<boolean> {
  const rows = await root
    .update(users)
    .set({ recoveryHashes: sql`array_remove(${users.recoveryHashes}, ${hash})` })
    .where(and(eq(users.id, id), sql`${hash} = any(${users.recoveryHashes})`))
    .returning({ id: users.id });
  return rows.length === 1;
}

export const deleteUser = ({ root }: Database, id: string) => root.delete(users).where(eq(users.id, id));
