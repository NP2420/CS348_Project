/**
 * PURPOSE:
 *   Defines the HTTP endpoints used to create, retrieve, update, publish,
 *   and manage forms.
 *
 * RESPONSIBILITIES:
 *   - Define form-related API routes.
 *   - Validate and parse incoming form request data.
 *   - Invoke the appropriate form service operations.
 *   - Return form results using the API's response format.
 *   - Apply authentication and request-level middleware where required.
 *
 * ARCHITECTURAL ROLE:
 *   Route layer. This module acts as the HTTP boundary for form
 *   functionality, translating incoming HTTP requests into service calls
 *   and service results into HTTP responses.
 *
 * REQUIREMENTS:
 *   - Routes must validate required parameters before invoking services.
 *   - Routes must delegate form business logic to the forms service layer.
 *   - Protected form operations must require authentication and appropriate
 *     access to the requested form.
 *   - Routes must return consistent API responses and status codes.
 *
 * CONSTRAINTS:
 *   - Must not contain SQL queries.
 *   - Must not contain form business logic.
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
 *   Form routes define the HTTP interface for form management. The route
 *   layer handles HTTP concerns, while the forms service coordinates form
 *   workflows and business rules and the forms repository handles database
 *   access.
 */