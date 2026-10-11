import type { Pool, PoolClient } from "pg";

// Common query interface for db pools and transaction clients
export type Executor = Pick<Pool | PoolClient, "query">;
