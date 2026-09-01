/**
 * PURPOSE:
 *   Defines TypeScript types representing data structures persisted in the
 *   application's PostgreSQL database.
 *
 * RESPONSIBILITIES:
 *   - Represent database rows and database-specific data structures in
 *     TypeScript.
 *   - Provide type safety when working with data returned from repositories.
 *   - Keep database representations consistent across the data-access layer.
 *   - Document the expected shape of persisted data within the backend.
 *
 * ARCHITECTURAL ROLE:
 *   Database-layer type definitions. These types provide a typed boundary
 *   between PostgreSQL data and the rest of the backend, primarily for use
 *   by repositories and services.
 *
 * REQUIREMENTS:
 *   - Database types must accurately represent the corresponding database
 *     schema.
 *   - Nullable database columns must be represented as nullable TypeScript
 *     values.
 *   - Database-specific representations must be distinguished from API
 *     representations where their structures differ.
 *   - Types should be updated when the corresponding database schema changes.
 *
 * CONSTRAINTS:
 *   - Must not contain database queries or persistence logic.
 *   - Must not contain HTTP request or response types.
 *   - Must not contain business logic.
 *   - Must not be used as a substitute for runtime validation.
 *   - Must not expose database-specific implementation details as API
 *     contracts unless intentionally required.
 *
 * DEPENDENCIES:
 *   - TypeScript.
 *   - Database schema definitions.
 *
 * NOTES:
 *   TypeScript provides compile-time guarantees only; it does not validate
 *   values returned by PostgreSQL at runtime. These types therefore describe
 *   the expected database representation but do not replace database
 *   constraints or runtime validation where required.
 */