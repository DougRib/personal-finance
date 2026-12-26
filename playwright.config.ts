import { defineConfig } from '@playwright/test';
import { PORT } from './e2e/server';

/** Testa a versão web exportada, servida pela própria API, com um banco novo. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  // Na CI o erro vira anotação na execução, visível sem abrir o log.
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  globalSetup: './e2e/server.ts',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Na máquina local usa o Edge já instalado; na CI, o Chromium do Playwright.
    channel: process.env.CI ? undefined : 'msedge',
    locale: 'pt-BR',
    screenshot: 'only-on-failure',
  },
});
