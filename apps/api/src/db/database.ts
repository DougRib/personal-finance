import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { drizzle as drizzleNode } from 'drizzle-orm/node-postgres';
import { migrate as migrateNode } from 'drizzle-orm/node-postgres/migrator';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import * as schema from './schema';

export type Db = PgliteDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

export interface Database {
  /** Sem filtro de dono. Uso restrito à autenticação. */
  root: Db;
  /** Executa em transação limitada às linhas do usuário. */
  scoped<T>(userId: string, work: (tx: Tx) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

const migrationsFolder = fileURLToPath(new URL('./migrations', import.meta.url));

/**
 * Com `url`, usa um PostgreSQL. Sem ela, usa o PGlite (PostgreSQL embutido),
 * gravando em `dataDir` ou em memória quando não há pasta.
 */
export async function createDatabase({ url, dataDir }: { url?: string; dataDir?: string }): Promise<Database> {
  let root: Db;
  let close: () => Promise<void>;

  if (url) {
    const db = drizzleNode(url, { schema });
    await migrateNode(db, { migrationsFolder });
    root = db as unknown as Db;
    close = () => db.$client.end();
  } else {
    if (dataDir) await mkdir(dataDir, { recursive: true });
    const client = new PGlite(dataDir);
    root = drizzlePglite(client, { schema });
    await migratePglite(root, { migrationsFolder });
    close = () => client.close();
  }

  return {
    root,
    close,
    scoped: (userId, work) =>
      root.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
        await tx.execute(sql`set local role app_user`);
        return work(tx);
      }),
  };
}
