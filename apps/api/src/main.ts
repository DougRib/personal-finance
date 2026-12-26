import { loadConfig } from './config';
import { createDatabase } from './db/database';
import { buildServer } from './http/server';

const config = loadConfig();
const database = await createDatabase(config.database);
const app = await buildServer(database, config.app);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    await database.close();
    process.exit(0);
  });
}

await app.listen({ host: config.host, port: config.port });
if (!config.app.webDir) app.log.info('Versão web ainda não gerada: rode "pnpm build:web".');
