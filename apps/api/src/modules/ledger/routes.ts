import { transactionInput, transactionQuery, transferInput } from '@mywallet/contracts';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../../db/database';
import { idParam, parse } from '../../http/request';
import { ledgerService } from './service';

export async function ledgerRoutes(app: FastifyInstance, { database }: { database: Database }) {
  const service = ledgerService(database);

  app.get('/transactions', (request) => service.list(request.userId, parse(transactionQuery, request.query)));
  app.post('/transactions', async (request, reply) => {
    reply.status(201);
    return service.create(request.userId, parse(transactionInput, request.body));
  });
  app.delete('/transactions/:id', async (request, reply) => {
    await service.remove(request.userId, idParam(request));
    reply.status(204);
  });
  app.post('/transfers', async (request, reply) => {
    await service.transfer(request.userId, parse(transferInput, request.body));
    reply.status(201);
    return { ok: true };
  });
}
