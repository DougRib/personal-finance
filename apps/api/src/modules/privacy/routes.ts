import { passwordInput } from '@mywallet/contracts';
import { asc } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Config } from '../../config';
import type { Database } from '../../db/database';
import { bills, cards, installments, occurrences, purchases, transactions } from '../../db/schema';
import { parse } from '../../http/request';
import { listAccounts } from '../accounts/repository';
import { listCategories } from '../categories/repository';
import { deleteUser } from '../identity/repository';
import { identityService } from '../identity/service';
import { SESSION_COOKIE } from '../identity/sessions';

/** Direitos da LGPD: levar os dados embora e apagar a conta. */
export async function privacyRoutes(app: FastifyInstance, { database, config }: { database: Database; config: Config }) {
  const identity = identityService(database, config);

  app.get('/export', async (request) =>
    database.scoped(request.userId, async (tx) => ({
      accounts: await listAccounts(tx),
      categories: await listCategories(tx),
      bills: await tx.select().from(bills).orderBy(asc(bills.createdAt)),
      occurrences: await tx.select().from(occurrences).orderBy(asc(occurrences.dueOn)),
      transactions: await tx.select().from(transactions).orderBy(asc(transactions.date)),
      cards: await tx.select().from(cards).orderBy(asc(cards.createdAt)),
      purchases: await tx.select().from(purchases).orderBy(asc(purchases.date)),
      installments: await tx.select().from(installments).orderBy(asc(installments.invoiceMonth)),
    })),
  );

  app.delete('/me', { config: { rateLimit: { max: config.authRateLimit, timeWindow: '1 minute' } } }, async (request, reply) => {
    await identity.checkPassword(request.userId, parse(passwordInput, request.body).password);
    await deleteUser(database, request.userId);
    reply.clearCookie(SESSION_COOKIE, { path: '/' }).status(204);
  });
}
