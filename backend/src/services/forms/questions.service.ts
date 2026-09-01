/**
 * PURPOSE:
 *   Implements the application's question-management workflows for questions
 *   belonging to forms, including creation, retrieval, updating, ordering,
 *   and removal.
 *
 * RESPONSIBILITIES:
 *   - Create questions for forms.
 *   - Retrieve questions belonging to a form.
 *   - Validate and coordinate question updates.
 *   - Manage question ordering within a form.
 *   - Manage question options for choice-based questions where applicable.
 *   - Enforce rules governing which question changes are permitted based on
 *     the form's lifecycle state.
 *   - Enforce form ownership and other access requirements before modifying
 *     questions.
 *   - Coordinate transactional operations when a question change requires
 *     multiple database modifications.
 *
 * ARCHITECTURAL ROLE:
 *   Application service within the forms domain. This module defines the
 *   application's question-management workflows and coordinates form and
 *   question repositories without handling HTTP requests or directly
 *   accessing the database.
 *
 * REQUIREMENTS:
 *   - Every question must belong to a valid form.
 *   - Question types and associated configuration must be valid.
 *   - Question ordering must remain consistent within a form.
 *   - Choice-based questions must maintain valid question options.
 *   - Changes to published forms must follow the application's publication
 *     and response-integrity rules.
 *   - Question modifications must verify that the requesting user has the
 *     required access to the form.
 *   - Multi-step question operations must be atomic when partial completion
 *     could leave the form in an invalid state.
 *   - Persistence must be performed through the appropriate repositories.
 *
 * CONSTRAINTS:
 *   - Must not depend on Express request or response objects.
 *   - Must not contain raw SQL or directly access PostgreSQL.
 *   - Must not determine HTTP status codes or response formatting.
 *   - Must not implement authentication.
 *   - Must not perform statistical analysis or response processing.
 *   - Must not rely solely on frontend validation for data integrity or
 *     authorization.
 *
 * DEPENDENCIES:
 *   - Question repository for question persistence and retrieval.
 *   - Form repository for form state and ownership information.
 *   - Transaction utilities for atomic multi-step question operations.
 *   - Application error types from lib/errors.ts.
 *   - Shared question validation schemas where applicable.
 *
 * NOTES:
 *   Questions are modeled as part of the forms domain because their lifecycle
 *   is constrained by the form that contains them. The service coordinates
 *   question-level workflows, while repositories remain responsible only for
 *   data access. Database constraints should provide an additional layer of
 *   protection for relationships, ordering, and response integrity.
 */