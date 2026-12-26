import { accountInput, accountPatch, adjustInput } from '@mywallet/contracts';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../../db/database';
import { idParam, parse } from '../../http/request';
import { accountService } from './service';

export async function accountRoutes(app: FastifyInstance, { database }: { database: Database }) {
  const service = accountService(database);

  app.get('/accounts', (request) => service.list(request.userId));
  app.post('/accounts', async (request, reply) => {
    reply.status(201);
    return service.create(request.userId, parse(accountInput, request.body));
  });
  app.patch('/accounts/:id', async (request) => {
    await service.update(request.userId, idParam(request), parse(accountPatch, request.body));
    return { ok: true };
  });
  app.post('/accounts/:id/adjust', async (request) => {
    await service.adjust(request.userId, idParam(request), parse(adjustInput, request.body));
    return { ok: true };
  });
  app.delete('/accounts/:id', async (request, reply) => {
    await service.remove(request.userId, idParam(request));
    reply.status(204);
  });
}
