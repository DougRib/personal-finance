import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const source = fileURLToPath(new URL('../src', import.meta.url));

describe('camadas', () => {
  it('o domínio não depende de banco, rede, tela nem de outros pacotes', () => {
    const external = readdirSync(source).flatMap((file) =>
      [...readFileSync(`${source}/${file}`, 'utf8').matchAll(/from '([^']+)'/g)]
        .map((match) => `${file}: ${match[1]}`)
        .filter((entry) => !entry.includes(': ./')),
    );
    expect(external).toEqual([]);
  });
});
