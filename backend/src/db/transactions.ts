import type { PoolClient } from "pg";

import { pool } from "./pool.js";
import { logger } from "../lib/logger.js";

// Postgres isolation levels.
const ISOLATION_LEVELS = [
    "READ COMMITTED", // Each statement sees data committed before it started
    "REPEATABLE READ", // Every statement sees one snapshot, taken at the first query
    "SERIALIZABLE", // As if transactions ran one after another
] as const;

export type IsolationLevel = (typeof ISOLATION_LEVELS)[number];

// Execute a group of database operations atomically within a transaction.
export async function withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
    isolationLevel: IsolationLevel = "READ COMMITTED",
): Promise<T> {
    // The level is written into the SQL text (it can't be a $1 parameter), so
    // check it against the fixed list at runtime too, not only at compile time.
    if (!ISOLATION_LEVELS.includes(isolationLevel)) {
        throw new Error(`Unknown isolation level: ${isolationLevel}`);
    }

    const client = await pool.connect();

    try {
        await client.query(`BEGIN ISOLATION LEVEL ${isolationLevel}`);

        const result = await fn(client);

        await client.query("COMMIT");

        return result;
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            logger.error({ err: rollbackError }, "Failed to roll back database transaction");
        }

        throw error;
    } finally {
        client.release();
    }
}
