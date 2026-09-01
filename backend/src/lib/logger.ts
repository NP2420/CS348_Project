/**
 * PURPOSE:
 *   Provides a centralized, structured interface for recording application
 *   events, warnings, errors, and diagnostic information.
 *
 * RESPONSIBILITIES:
 *   - Provide standardized logging methods for different severity levels.
 *   - Produce consistent log output across the backend.
 *   - Include useful contextual information with log messages when available.
 *   - Provide a single logging interface that can later be connected to a
 *     production logging system without changing application code.
 *
 * ARCHITECTURAL ROLE:
 *   Shared backend infrastructure primitive. This module provides a common
 *   logging interface to the rest of the application without coupling
 *   application code to a specific logging implementation or output format.
 *
 * REQUIREMENTS:
 *   - Support at least info, warn, and error log levels.
 *   - Log messages must have a consistent structure.
 *   - Errors should preserve useful error information such as the message
 *     and stack trace.
 *   - Logging should support optional structured contextual data.
 *
 * CONSTRAINTS:
 *   - Must not contain business logic.
 *   - Must not perform application operations based on log messages.
 *   - Must not expose sensitive information such as passwords, tokens, or
 *     other credentials.
 *   - Callers should not need to know where or how logs are ultimately stored.
 *
 * DEPENDENCIES:
 *   - None initially.
 *
 * NOTES:
 *   Logging is intentionally centralized so that the backend has one
 *   consistent logging interface. The initial implementation may write to
 *   stdout/stderr, while a production implementation could later route
 *   structured logs to a dedicated logging system.
 */