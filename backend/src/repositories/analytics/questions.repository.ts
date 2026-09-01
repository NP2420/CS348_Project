/**
 * PURPOSE:
 *   Provides database access operations for retrieving question-level data
 *   required by the analytics and statistics services.
 *
 * RESPONSIBILITIES:
 *   - Execute SQL queries for retrieving and aggregating data for individual
 *     questions.
 *   - Calculate question-level sufficient statistics such as counts,
 *     frequencies, averages, variances, percentiles, and distributions.
 *   - Retrieve structured response data needed for statistical inference.
 *   - Provide reusable analytics-specific data-access operations without
 *     exposing database details to the statistics service.
 *
 * ARCHITECTURAL ROLE:
 *   Analytics repository layer. This module isolates PostgreSQL-specific
 *   analytical queries for individual questions from the statistics service.
 *   It serves as the database-side computation layer for question-level
 *   analysis.
 *
 * REQUIREMENTS:
 *   - All question-level analytics SQL must be contained within this
 *     repository.
 *   - Queries must use parameterized values.
 *   - Aggregations should be performed in PostgreSQL when practical rather
 *     than transferring unnecessary raw response data to the application.
 *   - Queries must respect the question type when determining applicable
 *     values and aggregations.
 *   - Queries must return sufficient statistics or structured datasets that
 *     can be consumed by the statistics service.
 *
 * CONSTRAINTS:
 *   - Must not contain statistical inference logic such as hypothesis tests,
 *     p-value calculations, or statistical distribution implementations.
 *   - Must not contain HTTP request or response handling.
 *   - Must not contain application-level business workflows.
 *   - Must not format API responses.
 *   - Must access PostgreSQL through the shared database layer.
 *
 * DEPENDENCIES:
 *   - PostgreSQL database layer from db/pool.ts or db/transaction.ts.
 *   - Question, response, and answer database types from
 *     types/database.ts.
 *
 * NOTES:
 *   Question-level analytics are separated from form-level analytics so that
 *   queries can be organized around the specific data required for each
 *   question. PostgreSQL should perform efficient aggregation and data
 *   reduction, while the statistics service performs inference using the
 *   resulting data.
 */