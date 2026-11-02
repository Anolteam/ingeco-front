import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// Directory of the backend repository checkout (defaults to the sibling `back` folder).
const backDir = path.resolve(process.env.BACK_DIR ?? '../back')
// Python executable able to run the backend (activate the backend venv or override this).
const python = process.env.BACK_PYTHON ?? 'python'
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  // The backend keeps its data in memory: run serially to keep tests deterministic.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // FastAPI backend, reached by the front through the Vite `/api` proxy.
      command: `${python} -m uvicorn app.main:app --host 127.0.0.1 --port 8000`,
      cwd: backDir,
      url: 'http://127.0.0.1:8000/health',
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
  ],
})
