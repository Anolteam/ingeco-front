import path from 'node:path'
import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Locate the sibling backend checkout, while preserving explicit CI/local overrides.
const backDir = path.resolve(process.env.BACK_DIR ?? (existsSync('../ingeco-back') ? '../ingeco-back' : '../back'))
// Python executable able to run the backend (activate the backend venv or override this).
const venvPython = path.join(backDir, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const python = process.env.BACK_PYTHON ?? (existsSync(venvPython) ? venvPython : 'python')
const isCI = Boolean(process.env.CI)
const backPort = process.env.BACK_PORT ?? '8000'
const frontPort = process.env.FRONT_PORT ?? '5173'
const backendURL = `http://127.0.0.1:${backPort}`

export default defineConfig({
  testDir: './e2e',
  // The backend keeps its data in memory: run serially to keep tests deterministic.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${frontPort}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // FastAPI backend, reached by the front through the Vite `/api` proxy.
      command: `"${python}" -B -m uvicorn app.main:app --host 127.0.0.1 --port ${backPort}`,
      cwd: backDir,
      url: `${backendURL}/health`,
      env: { DATABASE_HOST: '' },
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${frontPort} --strictPort`,
      url: `http://127.0.0.1:${frontPort}`,
      env: { VITE_BACKEND_URL: backendURL },
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
  ],
})
