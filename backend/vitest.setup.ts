import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { afterAll, beforeEach, vi } from "vitest";

const dirname = path.dirname(fileURLToPath(import.meta.url));

config({ path: path.resolve(dirname, "../.env.test"), quiet: true });
process.env.NODE_ENV ??= "test";
process.env.LOG_LEVEL ??= "silent";
// Tests make many requests from one address; don't let the global and sign-up limiters interfere.
process.env.GLOBAL_RATE_LIMIT ??= "100000";
process.env.REGISTER_RATE_LIMIT ??= "100000";

const databaseName = new URL(process.env.DATABASE_URL ?? "postgres://x/none").pathname.slice(1);

// Refuse to run destructive tests against a non-test database.
if (!databaseName.endsWith("_test")) {
    throw new Error(
        `Refusing to run tests against database "${databaseName}". ` +
            "Point DATABASE_URL at a database whose name ends in _test (see .env.test.example).",
    );
}

const { pool, closePool } = await import("./src/db/pool.js");
const { clearSentEmails } = await import("./src/lib/mail-transports.js");

beforeEach(async () => {
    await pool.query("TRUNCATE TABLE users CASCADE");
    clearSentEmails();
    // Keeps tests off the network. The only outgoing request is the breached-password check, so
    // by default it finds nothing; tests that need a breach replace this.
    vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(new Response(""))),
    );
});

afterAll(async () => {
    await closePool();
});
