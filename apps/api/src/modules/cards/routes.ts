import {
  cardInput, cardPatch, invoiceQuery, isoMonth, movePurchaseInput, payInput, purchaseInput,
} from '@mywallet/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Database } from '../../db/database';
import { idParam, parse } from '../../http/request';
import { cardService } from './service';

const monthParam = (request: FastifyRequest) => parse(isoMonth, (request.params as { month?: string }).month);

export async function cardRoutes(app: FastifyInstance, { database }: { database: Database }) {
  const service = cardService(database);

  app.get('/cards', (request) => service.list(request.userId, parse(invoiceQuery, request.query).today));
  app.post('/cards', async (request, reply) => {
    reply.status(201);
    return service.create(request.userId, parse(cardInput, request.body));
  });
  app.patch('/cards/:id', async (request) => {
    await service.update(request.userId, idParam(request), parse(cardPatch, request.body));
    return { ok: true };
  });
  app.delete('/cards/:id', async (request, reply) => {
    await service.remove(request.userId, idParam(request));
    reply.status(204);
  });

  app.get('/cards/:id/invoices/:month', (request) => {
    const { today } = parse(invoiceQuery, request.query);
    return service.invoice(request.userId, idParam(request), monthParam(request), today);
  });
  app.post('/cards/:id/invoices/:month/pay', async (request) => {
    await service.pay(request.userId, idParam(request), monthParam(request), parse(payInput, request.body));
    return { ok: true };
  });
  app.post('/cards/:id/invoices/:month/unpay', async (request) => {
    await service.unpay(request.userId, idParam(request), monthParam(request));
    return { ok: true };
  });

  app.post('/cards/:id/purchases', async (request, reply) => {
    const id = idParam(request);
    const input = parse(purchaseInput, request.body);
    reply.status(201);
    return service.buy(request.userId, id, input);
  });
  app.post('/purchases/:id/move', async (request) => {
    await service.move(request.userId, idParam(request), parse(movePurchaseInput, request.body).direction);
    return { ok: true };
  });
  app.delete('/purchases/:id', async (request, reply) => {
    await service.removePurchase(request.userId, idParam(request));
    reply.status(204);
  });
}
