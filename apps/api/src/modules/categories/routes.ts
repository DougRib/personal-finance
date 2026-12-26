import { categoryInput } from '@mywallet/contracts';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../../db/database';
import { categories } from '../../db/schema';
import { parse } from '../../http/request';
import { conflict, isUniqueViolation } from '../../shared/errors';
import { listCategories } from './repository';

export async function categoryRoutes(app: FastifyInstance, { database }: { database: Database }) {
  app.get('/categories', (request) => database.scoped(request.userId, listCategories));

  app.post('/categories', async (request, reply) => {
    const input = parse(categoryInput, request.body);
    const userId = request.userId;
    try {
      const [row] = await database.scoped(userId, (tx) =>
        tx.insert(categories).values({ ...input, userId }).returning({ id: categories.id }),
      );
      reply.status(201);
      return row;
    } catch (error) {
      if (isUniqueViolation(error)) throw conflict('Essa categoria já existe.');
      throw error;
    }
  });
}
