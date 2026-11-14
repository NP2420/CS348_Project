import pg from "pg";

import { config } from "../config/index.js";
import { logger } from "../lib/logger.js";

const { Pool, types } = pg;


// Parse PostgreSQL INT8 values as JavaScript numbers.
// Current application values stay within Number.MAX_SAFE_INTEGER.
// If larger values are introduced, preserve them as strings.
types.setTypeParser(
    types.builtins.INT8,
    (value) => Number.parseInt(value, 10)
);

export const pool = new Pool({
    connectionString: config.db.connectionString,
    max: config.db.max,
    idleTimeoutMillis: config.db.idleTimeoutMillis,
    connectionTimeoutMillis: config.db.connectionTimeoutMillis,
});

// Without a listener, an error on an idle client would crash the process.
pool.on("error", (error) => {
    logger.error({ err: error }, "Unexpected error on idle database client");
});

export async function closePool(): Promise<void> {
    await pool.end();
}
