/**
 * PURPOSE:
 *   Provides database access operations for creating, retrieving, updating,
 *   and deleting questions belonging to forms.
 *
 * RESPONSIBILITIES:
 *   - Execute SQL queries related to form questions.
 *   - Retrieve questions and their associated data from the database.
 *   - Persist changes to question records.
 *   - Provide reusable data-access operations for the forms service layer.
 *   - Enforce data-access constraints that are naturally expressed through
 *     SQL, such as form ownership and question-to-form relationships.
 *
 * ARCHITECTURAL ROLE:
 *   Repository layer. This module isolates PostgreSQL-specific data access
 *   for questions from the service and route layers. Services interact with
 *   questions through this repository without needing to know how question
 *   data is stored or queried.
 *
 * REQUIREMENTS:
 *   - All question-related SQL must be contained within this repository.
 *   - Queries must use parameterized values.
 *   - Queries must preserve the relationship between questions and their
 *     parent forms.
 *   - Question ordering must be handled using the question position stored
 *     in the database.
 *   - Operations requiring ownership or resource access must include the
 *     appropriate authorization predicates in their database queries.
 *
 * CONSTRAINTS:
 *   - Must not contain HTTP request or response handling.
 *   - Must not contain application business logic.
 *   - Must not determine whether a question modification is permitted as
 *     an application workflow.
 *   - Must not format HTTP responses.
 *   - Must not expose raw database errors as API responses.
 *   - Must access PostgreSQL through the shared database layer.
 *
 * DEPENDENCIES:
 *   - PostgreSQL database layer from db/pool.ts or db/transaction.ts.
 *   - Question database types from types/database.ts.
 *
 * NOTES:
 *   Questions are owned by forms and their persistence is therefore closely
 *   tied to the form data model. Structural operations involving questions,
 *   such as reordering or modifying published forms, may require transactions
 *   and should be coordinated by the service layer.
 */