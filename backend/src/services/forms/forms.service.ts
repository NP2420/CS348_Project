/**
 * PURPOSE:
 *   Implements the application's form-management workflows, including
 *   creating, retrieving, updating, publishing, and managing forms and their
 *   associated questions.
 *
 * RESPONSIBILITIES:
 *   - Create and retrieve forms.
 *   - Validate and coordinate form updates.
 *   - Manage the lifecycle of a form, including draft and published states.
 *   - Enforce application-level rules governing which form changes are
 *     permitted at each lifecycle stage.
 *   - Coordinate creation, modification, ordering, and removal of questions
 *     associated with a form.
 *   - Enforce form ownership and other form-level access requirements.
 *   - Coordinate transactional operations when a form change requires
 *     multiple database modifications.
 *
 * ARCHITECTURAL ROLE:
 *   Application service within the forms domain. This module defines the
 *   application's form-management workflows and coordinates repositories
 *   without handling HTTP requests or directly accessing the database.
 *
 * REQUIREMENTS:
 *   - Forms must have a valid owner.
 *   - Form updates must enforce the rules associated with the form's current
 *     lifecycle state.
 *   - Published forms must not allow structural changes that would invalidate
 *     existing responses.
 *   - Question ordering must remain valid and consistent within a form.
 *   - Operations affecting multiple related records must be atomic when
 *     partial completion could leave the form in an invalid state.
 *   - Access to forms must be checked before performing protected operations.
 *   - Persistence must be performed through the appropriate repositories.
 *
 * CONSTRAINTS:
 *   - Must not depend on Express request or response objects.
 *   - Must not contain raw SQL or directly access PostgreSQL.
 *   - Must not determine HTTP status codes or response formatting.
 *   - Must not contain authentication mechanisms.
 *   - Must not perform statistical analysis or response analytics.
 *   - Must not rely solely on the frontend to enforce ownership or lifecycle
 *     restrictions.
 *
 * DEPENDENCIES:
 *   - Form repository for form persistence and retrieval.
 *   - Question repository for question persistence and retrieval.
 *   - Transaction utilities for atomic multi-step form operations.
 *   - Application error types from lib/errors.ts.
 *   - Shared form and question validation schemas where applicable.
 *
 * NOTES:
 *   Forms are treated as an application domain rather than simply a database
 *   entity. The service coordinates the lifecycle of a form and its questions,
 *   while repositories remain responsible only for data access. Authorization
 *   decisions may be supported by repository-level ownership predicates as
 *   defense in depth, but the service remains responsible for enforcing the
 *   application's form-management workflow.
 */