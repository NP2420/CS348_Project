import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { afterAll, beforeEach } from "vitest";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Load the test database settings before the app reads its config.
// Variables already set (e.g. by CI) win over the file.
config({ path: path.resolve(dirname, "../.env.test"), quiet: true });
process.env.NODE_ENV ??= "test";
process.env.LOG_LEVEL ??= "silent";
// Tests make many requests from one address; don't let the global limiter interfere.
process.env.GLOBAL_RATE_LIMIT ??= "100000";

// Every test empties the database, so refuse to run against anything that
// isn't clearly a test database (e.g. the dev database from .env).
const databaseName = new URL(process.env.DATABASE_URL ?? "postgres://x/none").pathname.slice(1);

if (!databaseName.endsWith("_test")) {
    throw new Error(
        `Refusing to run tests against database "${databaseName}". ` +
            "Point DATABASE_URL at a database whose name ends in _test (see .env.test.example).",
    );
}

const { pool, closePool } = await import("./src/db/pool.js");

// Every test starts from an empty database. CASCADE also empties sessions,
// categories and tasks through their foreign keys to users.
beforeEach(async () => {
    await pool.query("TRUNCATE TABLE users CASCADE");
});

afterAll(async () => {
    await closePool();
});
