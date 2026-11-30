import { defineConfig, devices } from '@playwright/test';

const backendPort = 8000;
const devPort = 5173;
const previewPort = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${devPort}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: '"..\\backend\\.venv\\Scripts\\python.exe" -m uvicorn app.testing.e2e_app:app --host 127.0.0.1 --port 8000',
      cwd: '../backend',
      url: `http://127.0.0.1:${backendPort}/api/v1/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${devPort}`,
      url: `http://127.0.0.1:${devPort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { VITE_PROXY_TARGET: `http://127.0.0.1:${backendPort}` },
    },
    {
      command: `npm run preview -- --host 127.0.0.1 --port ${previewPort}`,
      url: `http://127.0.0.1:${previewPort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { VITE_PROXY_TARGET: `http://127.0.0.1:${backendPort}` },
    },
  ],
});
