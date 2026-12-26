import type { TotpSetup, User } from '@mywallet/contracts';
import { hash, verify as verifyHash } from '@node-rs/argon2';
import { generateSecret, generateURI, verify as verifyTotp } from 'otplib';
import QRCode from 'qrcode';
import type { Config } from '../../config';
import type { Database } from '../../db/database';
import { AppError, conflict, isUniqueViolation } from '../../shared/errors';
import { decrypt, encrypt, recoveryCode, sha256 } from './crypto';
import * as repo from './repository';

const APP_NAME = 'My Wallet';
const invalidLogin = () => new AppError(401, 'invalid_credentials', 'E-mail, senha ou código incorretos.');

export const toUser = (row: repo.UserRow): User => ({ id: row.id, email: row.email, totpEnabled: row.totpEnabled });

export function identityService(database: Database, config: Config) {
  // Comparar com um hash falso deixa o tempo igual quando o e-mail não existe.
  const dummyHash = hash('senha-que-ninguem-usa');

  async function userById(id: string) {
    const user = await repo.findById(database, id);
    if (!user) throw new AppError(401, 'unauthenticated', 'Entre novamente para continuar.');
    return user;
  }

  async function checkPassword(id: string, password: string) {
    const user = await userById(id);
    if (!(await verifyHash(user.passwordHash, password))) {
      throw new AppError(403, 'wrong_password', 'Senha incorreta.');
    }
    return user;
  }

  async function validCode(secret: string, code: string) {
    if (!/^\d{6}$/.test(code)) return false;
    return (await verifyTotp({ secret: decrypt(secret, config.encryptionKey), token: code, epochTolerance: 30 })).valid;
  }

  /** Aceita o código do autenticador ou um código de recuperação, que é descartado. */
  async function secondFactor(user: repo.UserRow, code: string) {
    if (user.totpSecret && (await validCode(user.totpSecret, code))) return true;
    const used = sha256(code);
    if (!user.recoveryHashes.includes(used)) return false;
    await repo.updateUser(database, user.id, { recoveryHashes: user.recoveryHashes.filter((h) => h !== used) });
    return true;
  }

  return {
    userById,
    checkPassword,

    async register(email: string, password: string) {
      if (!config.allowSignup && (await repo.countUsers(database)) > 0) {
        throw new AppError(403, 'signup_closed', 'O cadastro está fechado neste servidor.');
      }
      try {
        return await repo.insertUser(database, email, await hash(password));
      } catch (error) {
        if (isUniqueViolation(error)) throw conflict('Este e-mail já está cadastrado.');
        throw error;
      }
    },

    async login(email: string, password: string, code?: string) {
      const user = await repo.findByEmail(database, email);
      const matches = await verifyHash(user?.passwordHash ?? (await dummyHash), password);
      if (!user || !matches) throw invalidLogin();
      if (user.totpEnabled) {
        if (!code) throw new AppError(401, 'totp_required', 'Informe o código do autenticador.');
        if (!(await secondFactor(user, code))) throw invalidLogin();
      }
      return user;
    },

    async setupTotp(userId: string): Promise<TotpSetup> {
      const user = await userById(userId);
      if (user.totpEnabled) throw conflict('A verificação em duas etapas já está ativa.');
      const secret = generateSecret();
      await repo.updateUser(database, userId, { totpSecret: encrypt(secret, config.encryptionKey) });
      const uri = generateURI({ issuer: APP_NAME, label: user.email, secret });
      return { secret, uri, qrCode: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) };
    },

    async enableTotp(userId: string, code: string) {
      const user = await userById(userId);
      if (user.totpEnabled || !user.totpSecret || !(await validCode(user.totpSecret, code))) {
        throw new AppError(400, 'invalid_code', 'Código incorreto.');
      }
      const recoveryCodes = Array.from({ length: 8 }, recoveryCode);
      await repo.updateUser(database, userId, { totpEnabled: true, recoveryHashes: recoveryCodes.map(sha256) });
      return { recoveryCodes };
    },

    async disableTotp(userId: string, password: string) {
      await checkPassword(userId, password);
      await repo.updateUser(database, userId, { totpEnabled: false, totpSecret: null, recoveryHashes: [] });
    },
  };
}
