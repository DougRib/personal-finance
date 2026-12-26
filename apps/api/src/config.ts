import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Config {
  /** 32 bytes: cifra o segredo do 2FA no banco. */
  encryptionKey: Buffer;
  allowSignup: boolean;
  cookieSecure: boolean;
  corsOrigins: string[];
  /** Tentativas de login/cadastro por minuto e por IP. */
  authRateLimit: number;
  logger: boolean;
  /** Pasta da versão web exportada, servida pela própria API. */
  webDir?: string;
}

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));

function loadKey(dataDir: string): Buffer {
  const fromEnv = process.env.APP_KEY;
  const file = join(dataDir, 'app.key');
  if (!fromEnv && !existsSync(file)) {
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  const key = Buffer.from(fromEnv ?? readFileSync(file, 'utf8').trim(), 'hex');
  if (key.length !== 32) throw new Error('APP_KEY deve ter 64 caracteres hexadecimais');
  return key;
}

export function loadConfig() {
  const env = process.env;
  const dataDir = env.DATA_DIR ?? join(repoRoot, 'data');
  const webDir = env.WEB_DIR ?? join(repoRoot, 'apps', 'app', 'dist');
  return {
    // Só este computador, a menos que se peça a rede local (--lan).
    host: env.HOST ?? (process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1'),
    port: Number(env.PORT ?? 3333),
    database: { url: env.DATABASE_URL, dataDir: join(dataDir, 'pg') },
    app: {
      encryptionKey: loadKey(dataDir),
      allowSignup: env.ALLOW_SIGNUP === 'true',
      cookieSecure: env.COOKIE_SECURE === 'true',
      corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:8081').split(',').filter(Boolean),
      authRateLimit: 5,
      logger: true,
      webDir: existsSync(join(webDir, 'index.html')) ? webDir : undefined,
    } satisfies Config,
  };
}
