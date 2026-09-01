/**
 * PURPOSE:
 *   Provides a consistent mechanism for executing multiple database
 *   operations within a single PostgreSQL transaction.
 *
 * RESPONSIBILITIES:
 *   - Acquire a PostgreSQL client from the connection pool.
 *   - Begin a database transaction.
 *   - Execute the caller's database operations using the same client.
 *   - Commit the transaction when all operations succeed.
 *   - Roll back the transaction when an operation fails.
 *   - Release the database client back to the connection pool.
 *
 * ARCHITECTURAL ROLE:
 *   Database transaction infrastructure. This module manages the lifecycle
 *   and atomicity of database transactions without defining what the
 *   transaction is accomplishing.
 *
 * REQUIREMENTS:
 *   - Every transaction must begin with `BEGIN`.
 *   - Successful transactions must be committed.
 *   - Failed transactions must be rolled back.
 *   - The database client must always be released back to the pool.
 *   - All operations belonging to a transaction must use the same client.
 *   - Transaction boundaries must encompass the complete unit of work that
 *     must succeed or fail together.
 *
 * CONSTRAINTS:
 *   - Must not contain application-specific SQL queries.
 *   - Must not contain business logic.
 *   - Must not determine which operations belong in a transaction.
 *   - Must not create or manage its own connection pool.
 *   - Must not allow individual operations within a transaction to use the
 *     global pool instead of the transaction's client.
 *
 * DEPENDENCIES:
 *   - `pg` for PostgreSQL clients and transactions.
 *   - `db/pool.ts` for acquiring database clients.
 *
 * NOTES:
 *   A transaction provides atomicity across multiple database operations.
 *   The transaction helper manages how a transaction is executed, while the
 *   service layer determines which operations must succeed or fail together.
 *   Repositories accept the transaction client so multiple repository
 *   operations can participate in the same transaction.
 */