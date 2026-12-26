import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import staticFiles from '@fastify/static';
import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import { z } from 'zod';
import type { Config } from '../config';
import type { Database } from '../db/database';
import { accountRoutes } from '../modules/accounts/routes';
import { billRoutes } from '../modules/bills/routes';
import { cardRoutes } from '../modules/cards/routes';
import { categoryRoutes } from '../modules/categories/routes';
import { authRoutes } from '../modules/identity/routes';
import { authenticate } from '../modules/identity/sessions';
import { insightRoutes } from '../modules/insights/routes';
import { ledgerRoutes } from '../modules/ledger/routes';
import { privacyRoutes } from '../modules/privacy/routes';
import { AppError } from '../shared/errors';

export async function buildServer(database: Database, config: Config) {
  const options: FastifyServerOptions = {
    bodyLimit: 100_000,
    // Só método e caminho: nada de busca, corpo ou cabeçalhos no log.
    logger: config.logger
      ? { serializers: { req: (req: { method: string; url: string }) => ({ method: req.method, url: req.url.split('?')[0] }) } }
      : false,
  };
  const app = Fastify(options);

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        // Em rede local o app é servido por http.
        upgradeInsecureRequests: null,
      },
    },
  });
  await app.register(cors, {
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['content-type', 'x-mw', 'authorization'],
  });
  await app.register(cookie);
  await app.register(rateLimit, { global: false });

  // Contra CSRF: outro site não consegue enviar o cabeçalho próprio sem passar pelo CORS.
  app.addHook('onRequest', async (request) => {
    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    if (!safe && !request.headers['x-mw'] && !request.headers.authorization) {
      throw new AppError(403, 'forbidden', 'Requisição recusada.');
    }
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ code: 'invalid', message: 'Confira os dados informados.' });
    }
    if (error instanceof AppError) {
      return reply.status(error.status).send({ code: error.code, message: error.message });
    }
    if (error.statusCode === 429) {
      return reply.status(429).send({ code: 'rate_limited', message: 'Muitas tentativas. Aguarde um minuto.' });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply.status(error.statusCode).send({ code: 'invalid', message: 'Requisição inválida.' });
    }
    // O erro do banco carrega os valores da consulta: registra só o tipo.
    request.log.error({ name: error.name, code: error.code }, 'erro interno');
    return reply.status(500).send({ code: 'internal', message: 'Algo deu errado. Tente de novo.' });
  });

  app.decorateRequest('userId', '');
  await app.register(authRoutes, { prefix: '/api/auth', database, config });

  await app.register(
    async (api) => {
      api.addHook('onRequest', authenticate(database));
      api.addHook('onSend', async (_request, reply) => {
        reply.header('cache-control', 'no-store');
      });
      await api.register(accountRoutes, { database });
      await api.register(categoryRoutes, { database });
      await api.register(ledgerRoutes, { database });
      await api.register(billRoutes, { database });
      await api.register(cardRoutes, { database });
      await api.register(insightRoutes, { database });
      await api.register(privacyRoutes, { database, config });
    },
    { prefix: '/api' },
  );

  if (config.webDir) {
    await app.register(staticFiles, { root: config.webDir });
    app.setNotFoundHandler((request, reply) => {
      if (request.method !== 'GET' || request.url.startsWith('/api/')) {
        return reply.status(404).send({ code: 'not_found', message: 'Não encontrado.' });
      }
      return reply.sendFile('index.html');
    });
  }

  return app;
}
