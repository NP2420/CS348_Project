/**
 * PURPOSE:
 *   Provides database access operations for creating, retrieving, updating,
 *   and deleting form records.
 *
 * RESPONSIBILITIES:
 *   - Execute SQL queries related to forms.
 *   - Map database results into application-level form data.
 *   - Provide reusable data-access operations for the forms service layer.
 *   - Enforce data-access constraints that are naturally expressed through
 *     SQL, such as ownership predicates and database constraints.
 *
 * ARCHITECTURAL ROLE:
 *   Repository layer. This module isolates PostgreSQL-specific data access
 *   from the service and route layers. Services request form data through
 *   this repository without needing to know how the data is stored or
 *   queried.
 *
 * REQUIREMENTS:
 *   - All form-related SQL must be contained within this repository.
 *   - Queries must use parameterized values.
 *   - Queries must return predictable application-level data.
 *   - Operations requiring ownership or resource access must include the
 *     appropriate authorization predicates in their database queries.
 *
 * CONSTRAINTS:
 *   - Must not contain HTTP request or response handling.
 *   - Must not contain application business logic.
 *   - Must not determine application-level workflows.
 *   - Must not format HTTP responses.
 *   - Must not expose raw database errors as API responses.
 *   - Must access PostgreSQL through the shared database layer.
 *
 * DEPENDENCIES:
 *   - PostgreSQL database layer from db/pool.ts or db/transaction.ts.
 *   - Form database types from types/database.ts.
 *
 * NOTES:
 *   The repository is responsible for how form data is stored and retrieved,
 *   while the service layer is responsible for why and when those operations
 *   should occur. Resource-specific authorization predicates may be enforced
 *   here as an additional protection against unauthorized data access.
 */