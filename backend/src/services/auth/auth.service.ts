/**
 * PURPOSE:
 *   Implements the application's authentication workflows, including user
 *   registration, login, logout, and session management.
 *
 * RESPONSIBILITIES:
 *   - Register new users after validating the required account information.
 *   - Authenticate users by verifying their credentials.
 *   - Create and invalidate authentication sessions.
 *   - Coordinate user and session repositories as part of authentication
 *     workflows.
 *   - Return the authenticated user's identity and session information needed
 *     by the HTTP layer.
 *
 * ARCHITECTURAL ROLE:
 *   Application service. This module coordinates authentication workflows
 *   between the HTTP layer and the data-access layer. It defines what should
 *   happen during authentication without handling HTTP requests or directly
 *   performing database queries.
 *
 * REQUIREMENTS:
 *   - User credentials must be validated before authentication succeeds.
 *   - Passwords must be securely hashed and verified; plaintext passwords
 *     must never be stored.
 *   - Successful authentication must create a valid authentication session.
 *   - Invalid credentials must not reveal whether a specific account exists.
 *   - Logout must invalidate the relevant authentication session.
 *   - Authentication workflows must use the appropriate repositories rather
 *     than accessing the database directly.
 *
 * CONSTRAINTS:
 *   - Must not depend on Express request or response objects.
 *   - Must not contain HTTP status codes or response formatting.
 *   - Must not contain raw SQL or directly access PostgreSQL.
 *   - Must not implement resource-specific authorization rules.
 *   - Must not expose passwords, password hashes, session secrets, or other
 *     sensitive authentication data to callers.
 *
 * DEPENDENCIES:
 *   - User repository for user account persistence and lookup.
 *   - Session repository for authentication session persistence.
 *   - Password hashing and verification mechanism.
 *   - Application error types from lib/errors.ts.
 *
 * NOTES:
 *   Authentication answers "Who is this user?" Authorization answers
 *   "Is this user allowed to perform this action?" This service is responsible
 *   for the authentication workflow; resource-specific authorization belongs
 *   to the appropriate domain services and authorization logic.
 */