import { defineConfig } from '@playwright/test';
import { env } from 'node:process';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 90000,
  use: {
    actionTimeout: 10000,
    baseURL: 'http://localhost:5193',
    colorScheme: 'light',
    channel: env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: [
    { command: 'node test-support/browser-server.cjs', cwd: '../server', gracefulShutdown: { signal: 'SIGTERM', timeout: 10000 }, url: 'http://localhost:5093/api/health' },
    { command: 'npm run dev -- --mode e2e --port 5193 --strictPort', url: 'http://localhost:5193',
      env: { VITE_API_URL: 'http://localhost:5093/api' } },
  ],
});
