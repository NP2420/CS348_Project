import pg from "pg";

import { config } from "../config/index.js";
import { logger } from "../lib/logger.js";

// Configure & Manage application Postgres connection pool
const { Pool, types } = pg;

types.setTypeParser(types.builtins.INT8, (value) => Number.parseInt(value, 10));

export const pool = new Pool({
    connectionString: config.db.connectionString,
    max: config.db.max,
    idleTimeoutMillis: config.db.idleTimeoutMillis,
    connectionTimeoutMillis: config.db.connectionTimeoutMillis,
});

// Log Err
pool.on("error", (error) => {
    logger.error({ err: error }, "Unexpected error on idle database client");
});

// Graceful close
export async function closePool(): Promise<void> {
    await pool.end();
}
