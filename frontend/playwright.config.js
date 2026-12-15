import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: 'http://127.0.0.1:4188',
    channel: 'chrome',
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] },
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'python -m uvicorn main:app --host 127.0.0.1 --port 8000',
      cwd: '../backend',
      url: 'http://127.0.0.1:8000/health',
      env: { DATABASE_URL: '', OPENAI_API_KEY: '', TWILIO_AUTH_TOKEN: '' },
    },
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 4188 --strictPort',
      url: 'http://127.0.0.1:4188',
    },
  ],
});
