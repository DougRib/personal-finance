import { loginInput, passwordInput, profileInput, registerInput, totpEnableInput, type AuthResult } from '@mywallet/contracts';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Config } from '../../config';
import type { Database } from '../../db/database';
import { parse } from '../../http/request';
import type { UserRow } from './repository';
import { identityService, toUser } from './service';
import { authenticate, createSession, endSession, SESSION_COOKIE, SESSION_SECONDS, sessionToken } from './sessions';

export async function authRoutes(app: FastifyInstance, { database, config }: { database: Database; config: Config }) {
  const service = identityService(database, config);
  const limited = { config: { rateLimit: { max: config.authRateLimit, timeWindow: '1 minute' } } };
  const signedIn = { onRequest: authenticate(database) };
  const cookieOptions = {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: config.cookieSecure,
  } as const;

  async function openSession(request: FastifyRequest, reply: FastifyReply, user: UserRow): Promise<AuthResult> {
    const token = await createSession(database, user.id);
    reply.header('cache-control', 'no-store');
    // Na web o token nunca fica acessível ao JavaScript da página.
    if (request.headers['x-mw'] === 'native') return { user: toUser(user), token };
    reply.setCookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS });
    return { user: toUser(user) };
  }

  app.post('/register', limited, async (request, reply) => {
    const { email, password, name } = parse(registerInput, request.body);
    const user = await service.register(email, password, name);
    reply.status(201);
    return openSession(request, reply, user);
  });

  app.post('/login', limited, async (request, reply) => {
    const { email, password, code } = parse(loginInput, request.body);
    return openSession(request, reply, await service.login(email, password, code));
  });

  app.post('/logout', signedIn, async (request, reply) => {
    await endSession(database, sessionToken(request)!);
    reply.clearCookie(SESSION_COOKIE, cookieOptions).status(204);
  });

  app.get('/me', signedIn, async (request) => toUser(await service.userById(request.userId)));

  app.patch('/me', signedIn, async (request) => {
    const { name } = parse(profileInput, request.body);
    return toUser(await service.rename(request.userId, name));
  });

  app.post('/2fa/setup', signedIn, async (request) => service.setupTotp(request.userId));

  app.post('/2fa/enable', { ...signedIn, ...limited }, async (request) =>
    service.enableTotp(request.userId, parse(totpEnableInput, request.body).code),
  );

  app.post('/2fa/disable', { ...signedIn, ...limited }, async (request, reply) => {
    await service.disableTotp(request.userId, parse(passwordInput, request.body).password);
    reply.status(204);
  });
}
