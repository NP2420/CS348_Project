/**
 * PURPOSE:
 *   Provides centralized error-handling middleware for converting errors
 *   raised throughout the backend into consistent HTTP responses.
 *
 * RESPONSIBILITIES:
 *   - Catch errors propagated through the Express request pipeline.
 *   - Map known application errors to appropriate HTTP status codes.
 *   - Return errors using a consistent API response format.
 *   - Handle unexpected errors as internal server errors.
 *   - Log unexpected errors for server-side diagnosis.
 *
 * ARCHITECTURAL ROLE:
 *   HTTP middleware. This module acts as the boundary between the backend's
 *   internal error model and its external HTTP API.
 *
 * REQUIREMENTS:
 *   - Known application errors must map to their appropriate HTTP status.
 *   - Unexpected errors must result in an HTTP 500 response.
 *   - Error responses must follow a consistent structure.
 *   - Internal implementation details must not be exposed to clients.
 *
 * CONSTRAINTS:
 *   - Must not contain business logic.
 *   - Must not perform database operations.
 *   - Must not define application error types.
 *   - Must not duplicate error-handling logic across routes.
 *
 * DEPENDENCIES:
 *   - Express error-handling middleware interfaces.
 *   - Application error types from lib/errors.ts.
 *   - Logger from lib/logger.ts.
 *
 * NOTES:
 *   lib/errors.ts defines the application's error vocabulary, while this
 *   middleware determines how those errors are represented as HTTP responses.
 *   Unexpected errors should be logged while returning only a safe,
 *   generic response to the client.
 */