/**
 * PURPOSE:
 *   Defines the HTTP endpoints used to create, retrieve, update, and manage
 *   questions belonging to forms.
 *
 * RESPONSIBILITIES:
 *   - Define question-related API routes.
 *   - Validate and parse incoming question request data.
 *   - Invoke the appropriate forms service operations.
 *   - Return question results using the API's response format.
 *   - Apply authentication and request-level middleware where required.
 *
 * ARCHITECTURAL ROLE:
 *   Route layer. This module acts as the HTTP boundary for question
 *   functionality, translating incoming HTTP requests into service calls
 *   and service results into HTTP responses.
 *
 * REQUIREMENTS:
 *   - Routes must validate required parameters and question data before
 *     invoking services.
 *   - Routes must delegate question business logic to the forms service
 *     layer.
 *   - Protected question operations must require authentication and
 *     appropriate access to the parent form.
 *   - Routes must return consistent API responses and status codes.
 *
 * CONSTRAINTS:
 *   - Must not contain SQL queries.
 *   - Must not contain question or form business logic.
 *   - Must not access PostgreSQL directly.
 *   - Must not determine form ownership or permissions independently of the
 *     service layer.
 *   - Must not perform substantial data transformation beyond translating
 *     HTTP input and output.
 *
 * DEPENDENCIES:
 *   - Express.
 *   - Forms service layer.
 *   - Authentication middleware from middleware/auth.ts.
 *   - Request validation schemas where applicable.
 *
 * NOTES:
 *   Questions are managed as part of a form's structure. The route layer
 *   handles HTTP concerns, while the forms service coordinates question
 *   rules and form-level workflows and the questions repository handles
 *   database access.
 */