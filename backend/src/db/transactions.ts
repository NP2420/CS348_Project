import type { PoolClient } from "pg";

import { pool } from "./pool.js";
import { logger } from "../lib/logger.js";

// Postgres isolation levels.
export type IsolationLevel =
    | "READ COMMITTED"          // Knows committed prior
    | "REPEATABLE READ"         // Knows consistent snapshot
    | "SERIALIZABLE";           // Concurrent transaction behaves sequentially

// Execute a group of database operations atomically within a transaction.
export async function withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
    isolationLevel: IsolationLevel = "READ COMMITTED"
): Promise<T> {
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
            logger.error(
                { error: rollbackError },
                "Failed to rollback database transaction"
            );
        }

        throw error;
    } finally {
        client.release();
    }
}