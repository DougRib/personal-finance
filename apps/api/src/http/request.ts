import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { notFound } from '../shared/errors';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string;
  }
}

export const parse = <T extends z.ZodType>(schema: T, value: unknown): z.output<T> => schema.parse(value ?? {});

/** Um ID malformado é tratado como inexistente. */
export function idParam(request: FastifyRequest): string {
  const result = z.object({ id: z.uuid() }).safeParse(request.params);
  if (!result.success) throw notFound();
  return result.data.id;
}
