import type { PoolClient } from "pg";

import { pool } from "./pool.js";
import { logger } from "../lib/logger.js";

// Supported PostgreSQL transaction isolation levels (no dirty reads).
const ISOLATION_LEVELS = [
    "READ COMMITTED",  // Each statement sees data committed before it started
    "REPEATABLE READ", // All statements see the same transaction snapshot
    "SERIALIZABLE",    // Transactions behave as if executed in some sequential order
] as const;

export type IsolationLevel = (typeof ISOLATION_LEVELS)[number];

// Execute a group of database operations atomically within a transaction.
export async function withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
    isolationLevel: IsolationLevel = "READ COMMITTED",
): Promise<T> {

    if (!ISOLATION_LEVELS.includes(isolationLevel)) {
        throw new Error(`Unknown isolation level: ${isolationLevel}`);
    }

    const client = await pool.connect();

    let discardClient = false;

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
            discardClient = true;
        }

        throw error;
    } finally {
        client.release(discardClient);
    }
}
