/**
 * PURPOSE:
 *   Creates and manages the PostgreSQL connection pool used by the backend.
 *
 * RESPONSIBILITIES:
 *   - Create a single shared PostgreSQL connection pool for the application.
 *   - Configure the pool using validated application configuration.
 *   - Provide access to pooled database connections and queries.
 *   - Manage the lifecycle of database connections through the PostgreSQL pool.
 *
 * ARCHITECTURAL ROLE:
 *   Database infrastructure layer. This module provides the connection
 *   mechanism between the application and PostgreSQL without defining
 *   application-specific database operations.
 *
 * REQUIREMENTS:
 *   - The pool must use the validated database configuration from `config/`.
 *   - The application should use a shared pool rather than creating pools
 *     for individual requests or repositories.
 *   - Connections acquired from the pool must be properly released.
 *   - Pool configuration should respect the connection limits of the
 *     PostgreSQL instance.
 *
 * CONSTRAINTS:
 *   - Must not contain application-specific SQL queries.
 *   - Must not contain business logic.
 *   - Must not perform request validation or authorization.
 *   - Must not create a new pool per request, repository, or service.
 *   - Database-specific operations belong in `repositories/`.
 *   - Transaction orchestration belongs in `db/transaction.ts` or the
 *     appropriate service layer.
 *
 * DEPENDENCIES:
 *   - `pg` for PostgreSQL connection pooling.
 *   - `config/` for validated database configuration.
 *
 * NOTES:
 *   A connection pool allows multiple requests to reuse a bounded set of
 *   PostgreSQL connections rather than creating a new connection for every
 *   database operation. The pool is created once when the application is
 *   initialized and shared across the backend.
 */