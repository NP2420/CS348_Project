import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { beforeEach, afterAll } from "vitest";

const dirname = path.dirname(fileURLToPath(import.meta.url));

config({ path: path.resolve(dirname, "../.env.test") });

const { pool, closePool } = await import("./src/db/pool.js");

// Every test starts from an empty, known state. CASCADE pulls in sessions,
// email_verification_tokens, and user_settings via their FK to users.
beforeEach(async () => {
    await pool.query("TRUNCATE TABLE users CASCADE");
});

afterAll(async () => {
    await closePool();
});
