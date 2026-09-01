/**
 * PURPOSE:
 *   Loads, validates, and exposes the configuration required by the backend
 *   application.
 *
 * RESPONSIBILITIES:
 *   - Read configuration values from environment variables.
 *   - Validate configuration values at application startup.
 *   - Apply appropriate defaults for optional configuration.
 *   - Transform raw environment values into application-friendly types.
 *   - Expose a single validated configuration object to the rest of the backend.
 *
 * ARCHITECTURAL ROLE:
 *   Application configuration boundary. This module is responsible for
 *   translating untrusted external configuration into validated internal
 *   configuration that the rest of the application can safely consume.
 *
 * REQUIREMENTS:
 *   - Required environment variables must be present and valid.
 *   - Invalid configuration must cause application startup to fail.
 *   - Configuration values must be validated before being exposed to the
 *     rest of the application.
 *   - Environment-specific configuration must be controlled through
 *     environment variables rather than hardcoded application logic.
 *
 * CONSTRAINTS:
 *   - Must not contain business logic.
 *   - Must not access the database.
 *   - Must not configure Express middleware or routes.
 *   - Must not contain secrets directly in source code.
 *   - Other modules should not read `process.env` directly when the value
 *     represents application configuration.
 *
 * DEPENDENCIES:
 *   - Node.js environment variables.
 *   - Zod for runtime configuration validation.
 *
 * NOTES:
 *   Environment variables are untrusted runtime input just like HTTP
 *   request data. Validating configuration at startup ensures configuration
 *   errors fail fast rather than appearing later as runtime failures.
 */