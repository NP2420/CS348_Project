/**
 * PURPOSE:
 *   Defines standardized application error types used throughout the backend
 *   to represent expected failure conditions.
 *
 * RESPONSIBILITIES:
 *   - Define the base application error type.
 *   - Define standardized errors for common application failure conditions.
 *   - Provide structured information that error-handling middleware can use
 *     to determine the appropriate HTTP response.
 *
 * ARCHITECTURAL ROLE:
 *   Shared backend primitive. This module provides a common error vocabulary
 *   that can be used by routes, services, and repositories without coupling
 *   those layers to HTTP response handling.
 *
 * REQUIREMENTS:
 *   - Application errors must contain a stable error code.
 *   - Errors must preserve a human-readable message.
 *   - Errors may optionally contain additional structured details.
 *   - Error types must be distinguishable from unexpected JavaScript errors.
 *
 * CONSTRAINTS:
 *   - Must not send HTTP responses.
 *   - Must not import Express request or response types.
 *   - Must not contain business logic.
 *   - Must not perform database operations.
 *   - Must not determine HTTP response formatting.
 *
 * DEPENDENCIES:
 *   - None.
 *
 * NOTES:
 *   Error handling is intentionally split into two responsibilities:
 *   this module defines application-level errors, while error middleware
 *   translates those errors into HTTP responses.
 */