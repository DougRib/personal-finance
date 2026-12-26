import { and, eq, gt } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import type { Database } from '../../db/database';
import { sessions } from '../../db/schema';
import { AppError } from '../../shared/errors';
import { randomToken, sha256 } from './crypto';

export const SESSION_COOKIE = 'mw_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

export function sessionToken(request: FastifyRequest): string | undefined {
  const header = request.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : request.cookies[SESSION_COOKIE];
}

/** O banco guarda só o hash: um vazamento não entrega sessões válidas. */
export async function createSession({ root }: Database, userId: string): Promise<string> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
  await root.insert(sessions).values({ tokenHash: sha256(token), userId, expiresAt });
  return token;
}

export const endSession = ({ root }: Database, token: string) =>
  root.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));

export const authenticate = ({ root }: Database) =>
  async function (request: FastifyRequest) {
    const token = sessionToken(request);
    const [session] = token
      ? await root
          .select({ userId: sessions.userId })
          .from(sessions)
          .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())))
      : [];
    if (!session) throw new AppError(401, 'unauthenticated', 'Entre novamente para continuar.');
    request.userId = session.userId;
  };
