/**
 * PURPOSE:
 *   Defines the set of statistical analyses supported by the application
 *   and maps those analyses to the question types for which they are valid.
 *
 * RESPONSIBILITIES:
 *   - Define the analyses supported by the statistics subsystem.
 *   - Associate analyses with the question types they can operate on.
 *   - Provide a consistent mechanism for the statistics service to determine
 *     which analyses are applicable to a given question or combination of
 *     questions.
 *   - Provide the metadata or analysis handlers needed to dispatch an
 *     applicable analysis.
 *   - Prevent unsupported analyses from being selected for incompatible
 *     question types.
 *
 * ARCHITECTURAL ROLE:
 *   Statistics infrastructure and dispatch layer. This module acts as a
 *   registry between question types and statistical analysis capabilities.
 *   It describes which analyses are available and how they are selected,
 *   while the actual statistical calculations remain in the statistics
 *   service or dedicated analysis implementations.
 *
 * REQUIREMENTS:
 *   - Each supported analysis must explicitly define the question types or
 *     data shapes it accepts.
 *   - Unsupported question and analysis combinations must not be dispatched.
 *   - Analysis definitions must have stable identifiers that can be used by
 *     the API and frontend.
 *   - Adding a new analysis should require updating the registry rather than
 *     adding conditional logic throughout the statistics service.
 *   - The registry must provide enough information for the statistics service
 *     to determine applicable analyses without querying the database itself.
 *
 * CONSTRAINTS:
 *   - Must not perform database operations.
 *   - Must not contain HTTP request or response handling.
 *   - Must not contain authentication or authorization logic.
 *   - Must not perform statistical calculations itself.
 *   - Must not contain presentation-specific logic for the frontend.
 *   - Must not silently treat incompatible question types as compatible.
 *
 * DEPENDENCIES:
 *   - Shared question type definitions.
 *   - Statistical analysis types or implementations where required for
 *     dispatch.
 *
 * NOTES:
 *   The registry is intended to replace scattered conditional logic such as
 *   large chains of if-statements or switch statements based on question
 *   type. For example, numeric questions may support descriptive statistics,
 *   while categorical questions may support frequency analysis and
 *   chi-square tests. The registry describes these capabilities; the
 *   statistics subsystem is responsible for obtaining the required data and
 *   executing the selected analysis.
 */