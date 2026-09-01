/**
 * PURPOSE:
 *   Constructs and configures the Express application, including middleware,
 *   routes, and centralized error handling.
 *
 * RESPONSIBILITIES:
 *   - Create the Express application instance.
 *   - Register global middleware.
 *   - Register API routes.
 *   - Register centralized error-handling middleware.
 *   - Define the HTTP request/response pipeline.
 *
 * ARCHITECTURAL ROLE:
 *   HTTP application layer. This module defines how the backend handles
 *   incoming HTTP requests and routes them through the appropriate layers.
 *
 * REQUIREMENTS:
 *   - All API routes must be registered here or through route modules imported here.
 *   - Global middleware must be registered before the routes that depend on it.
 *   - Error-handling middleware must be registered after all routes.
 *   - The configured application must be exportable without starting an HTTP server.
 *
 * CONSTRAINTS:
 *   - Must not call `listen()`.
 *   - Must not contain business logic.
 *   - Must not contain database queries.
 *   - Must not contain application startup or shutdown logic.
 *   - Route-specific logic belongs in the appropriate route module.
 *
 * DEPENDENCIES:
 *   - Express.
 *   - Route modules.
 *   - Global middleware.
 *   - Error-handling middleware.
 *
 * NOTES:
 *   `app.ts` is intentionally separated from `server.ts` so the application
 *   can be imported by tests without starting an HTTP server.
 */