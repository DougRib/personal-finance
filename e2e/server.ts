import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const PORT = 3456;

/**
 * Sobe a API com um banco novo e derruba ao final. Não usamos o `webServer` do
 * Playwright porque no Windows o encerramento dele leva mais de um minuto.
 */
export default async function startServer() {
  const dataDir = mkdtempSync(join(tmpdir(), 'mywallet-e2e-'));
  const server = spawn(process.execPath, ['--import', 'tsx', 'apps/api/src/main.ts'], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const exited = new Promise((resolve) => server.once('exit', resolve));
  const stop = async () => {
    server.kill();
    await exited;
    rmSync(dataDir, { recursive: true, force: true });
  };

  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) throw new Error('O servidor de teste encerrou ao iniciar.');
    const ready = await fetch(`http://127.0.0.1:${PORT}`).then((r) => r.ok, () => false);
    if (ready) return stop;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  await stop();
  throw new Error('O servidor de teste não respondeu em 60 segundos.');
}
