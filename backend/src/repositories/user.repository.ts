/**
 * PURPOSE:
 *   Provides database access operations for creating, retrieving, and
 *   updating user records.
 *
 * RESPONSIBILITIES:
 *   - Execute SQL queries related to users.
 *   - Create and retrieve user records.
 *   - Update user account data when required.
 *   - Provide reusable user data-access operations for the authentication
 *     and user-related service layers.
 *   - Enforce data-access constraints that are naturally expressed through
 *     SQL, such as unique user identifiers.
 *
 * ARCHITECTURAL ROLE:
 *   Repository layer. This module isolates PostgreSQL-specific data access
 *   for users from the service, authentication, and HTTP layers.
 *
 * REQUIREMENTS:
 *   - All user-related SQL must be contained within this repository.
 *   - Queries must use parameterized values.
 *   - User identifiers such as email addresses must be handled according
 *     to the database's uniqueness constraints.
 *   - Queries must return predictable application-level data.
 *   - Sensitive credential data must not be unnecessarily returned by
 *     general user queries.
 *
 * CONSTRAINTS:
 *   - Must not contain HTTP request or response handling.
 *   - Must not contain authentication or authorization workflow logic.
 *   - Must not handle passwords or authentication credentials beyond the
 *     database operations required to persist them.
 *   - Must not format HTTP responses.
 *   - Must not expose raw database errors as API responses.
 *   - Must access PostgreSQL through the shared database layer.
 *
 * DEPENDENCIES:
 *   - PostgreSQL database layer from db/pool.ts or db/transaction.ts.
 *   - User database types from types/database.ts.
 *
 * NOTES:
 *   This repository is responsible for how user data is stored and
 *   retrieved. Authentication services determine how user records are used
 *   to establish identity, while authorization logic determines what an
 *   authenticated user is permitted to do.
 */