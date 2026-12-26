import { overviewQuery } from '@mywallet/contracts';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../../db/database';
import { parse } from '../../http/request';
import { overview } from './service';

export async function insightRoutes(app: FastifyInstance, { database }: { database: Database }) {
  app.get('/overview', (request) => overview(database, request.userId, parse(overviewQuery, request.query).today));
}
