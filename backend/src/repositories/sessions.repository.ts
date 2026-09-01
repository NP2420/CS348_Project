/**
 * PURPOSE:
 *   Provides database access operations for creating, retrieving, and
 *   invalidating user authentication sessions.
 *
 * RESPONSIBILITIES:
 *   - Execute SQL queries related to authentication sessions.
 *   - Create and persist new session records.
 *   - Retrieve sessions needed to authenticate requests.
 *   - Invalidate or delete sessions when authentication ends.
 *   - Provide reusable session data-access operations for the authentication
 *     service and middleware.
 *
 * ARCHITECTURAL ROLE:
 *   Repository layer. This module isolates PostgreSQL-specific session
 *   persistence from the authentication service and HTTP middleware.
 *
 * REQUIREMENTS:
 *   - All session-related SQL must be contained within this repository.
 *   - Queries must use parameterized values.
 *   - Session lookups must be able to determine whether a session is valid
 *     and associated with the expected user.
 *   - Session invalidation must be persisted in the database.
 *   - Sensitive session credentials must not be unnecessarily exposed.
 *
 * CONSTRAINTS:
 *   - Must not contain HTTP request or response handling.
 *   - Must not contain authentication workflow logic.
 *   - Must not determine whether a user is authorized to perform a
 *     particular action.
 *   - Must not manage cookies, headers, or other HTTP authentication
 *     mechanisms.
 *   - Must not format HTTP responses.
 *   - Must not expose raw database errors as API responses.
 *   - Must access PostgreSQL through the shared database layer.
 *
 * DEPENDENCIES:
 *   - PostgreSQL database layer from db/pool.ts or db/transaction.ts.
 *   - Session database types from types/database.ts.
 *
 * NOTES:
 *   This repository is responsible for persisting and retrieving sessions,
 *   while the authentication service and middleware determine how sessions
 *   are used to establish a user's identity. Session credentials should be
 *   stored and queried using a secure representation rather than exposing
 *   sensitive authentication data unnecessarily.
 */