import path from "node:path";
import { defineConfig } from "@playwright/test";

const API_PORT = Number(process.env.E2E_API_PORT ?? 18100);
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 15180);
const testDb = path.join("e2e", ".data", "test.db");

export const testEnv = {
  ACCOUNTABLE_DB: testDb,
  ACCOUNTABLE_TEST_MODE: "1",
  ACCOUNTABLE_TODAY: "2026-11-25",
};

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // The HTML report goes to playwright-report/, which CI uploads when a check fails.
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `uv run uvicorn backend.app.main:create_app --factory --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/meta`,
      env: { ...testEnv },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // Bound to 127.0.0.1, like baseURL: Vite's default "localhost" can resolve to ::1 only (as on
      // GitHub's Ubuntu runner), and then nothing answers at 127.0.0.1.
      command: `npm run dev -w frontend -- --port ${WEB_PORT} --host 127.0.0.1`,
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
