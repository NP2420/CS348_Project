import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// No-ops if the file doesn't exist (e.g. in CI, which sets these directly in the workflow instead)
loadEnv({ path: path.resolve(dirname, ".env.e2e") });

const FRONTEND_PORT = 5174;
const BACKEND_PORT = 3003;

export default defineConfig({
    testDir: "./e2e",
    timeout: 30000,
    // One worker: tests share one backend
    workers: 1,
    retries: 0,
    reporter: [["html", { open: "never" }], ["list"]],
    use: {
        baseURL: `http://localhost:${String(FRONTEND_PORT)}`,
        trace: "retain-on-failure",
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: [
        {
            command: "npm run start:e2e -w backend",
            port: BACKEND_PORT,
            reuseExistingServer: false,
            timeout: 30000,
        },
        {
            command: `npm run dev -w frontend -- --port ${String(FRONTEND_PORT)} --strictPort`,
            port: FRONTEND_PORT,
            reuseExistingServer: false,
            timeout: 30000,
            env: { VITE_API_PROXY_TARGET: `http://localhost:${String(BACKEND_PORT)}` },
        },
    ],
});
