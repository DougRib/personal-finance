import { billInput, billPatch, occurrencePatch, occurrenceQuery, overviewQuery, payInput } from '@mywallet/contracts';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../../db/database';
import { idParam, parse } from '../../http/request';
import { billService } from './service';

export async function billRoutes(app: FastifyInstance, { database }: { database: Database }) {
  const service = billService(database);

  app.get('/bills', (request) => service.list(request.userId));
  app.post('/bills', async (request, reply) => {
    const input = parse(billInput, request.body);
    reply.status(201);
    return service.create(request.userId, input);
  });
  app.patch('/bills/:id', async (request) => {
    const { today } = parse(overviewQuery, request.query);
    await service.update(request.userId, idParam(request), parse(billPatch, request.body), today);
    return { ok: true };
  });
  app.delete('/bills/:id', async (request, reply) => {
    await service.remove(request.userId, idParam(request));
    reply.status(204);
  });

  app.get('/occurrences', (request) => {
    const { month, today } = parse(occurrenceQuery, request.query);
    return service.occurrences(request.userId, month, today);
  });
  app.patch('/occurrences/:id', async (request) => {
    await service.setAmount(request.userId, idParam(request), parse(occurrencePatch, request.body));
    return { ok: true };
  });
  app.post('/occurrences/:id/pay', async (request) => {
    await service.pay(request.userId, idParam(request), parse(payInput, request.body));
    return { ok: true };
  });
  app.post('/occurrences/:id/unpay', async (request) => {
    await service.unpay(request.userId, idParam(request));
    return { ok: true };
  });
}
