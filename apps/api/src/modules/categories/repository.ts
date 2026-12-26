import type { CategoryKind } from '@mywallet/contracts';
import { asc, eq } from 'drizzle-orm';
import type { Tx } from '../../db/database';
import { categories } from '../../db/schema';
import { invalid, required } from '../../shared/errors';

export const listCategories = (tx: Tx) =>
  tx
    .select({ id: categories.id, name: categories.name, kind: categories.kind })
    .from(categories)
    .orderBy(asc(categories.kind), asc(categories.name));

/** A categoria precisa ser do usuário e do mesmo tipo (gasto ou ganho). */
export async function checkCategory(tx: Tx, id: string | null | undefined, kind: CategoryKind) {
  if (!id) return;
  const category = required(await tx.select().from(categories).where(eq(categories.id, id)));
  if (category.kind !== kind) throw invalid('Categoria não combina com o tipo do lançamento.');
}
