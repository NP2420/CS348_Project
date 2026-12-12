# Planner: CS348 task planner

A web app for planning coursework and other tasks: sign in, organise tasks into categories, and
run filtered reports (as a calendar or a table) with totals computed by the database.

Built for CS348 (databases). The graded parts map to the code like this:

| Requirement                              | Where                                                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Database design                          | [`docs/database/schema.md`](docs/database/schema.md), [`db/migrations/`](db/migrations/)                                                   |
| Insert / update / delete (Requirement 1) | Tasks page · [`backend/src/modules/tasks/tasks.repository.ts`](backend/src/modules/tasks/tasks.repository.ts)                              |
| Filtered report (Requirement 2)          | Report page · [`backend/src/modules/reports/reports.queries.ts`](backend/src/modules/reports/reports.queries.ts)                           |
| UI built from database data              | Category drop-downs · [`backend/src/modules/categories/categories.repository.ts`](backend/src/modules/categories/categories.repository.ts) |

## Features

- **Accounts:** sign up, log in, log out. Passwords are hashed with argon2; sessions are random
  tokens stored only as SHA-256 hashes, in an `httpOnly`, `SameSite=Lax` cookie.
- **Tasks:** create, edit, complete and delete tasks with a category, priority (1–5), due date,
  estimate and notes. Search, filter by status or category, and sort by any column.
- **Safe concurrent edits:** every update must include the version it was based on; an edit made
  from stale data is rejected (409) instead of overwriting someone else's change.
- **Report:** filter by priority range, category, status and due-date range. Shows the matching
  tasks on a month calendar or in a table, with totals (count, total estimate, average priority,
  done, overdue) calculated in SQL.

## Tech stack

| Layer    | Tools                                                                           |
| -------- | ------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Vite, TanStack Query, React Router, plain CSS             |
| Backend  | Node.js 24, Express 5, TypeScript, `pg` (raw, parameterized SQL), pino          |
| Database | PostgreSQL 17 (Docker), dbmate migrations                                       |
| Shared   | `shared/`: zod schemas used by both the browser and the API                     |
| Quality  | ESLint, Prettier, TypeScript strict mode, Vitest + Supertest, GitHub Actions CI |

## Project structure

```
backend/
  src/
    modules/         one folder per feature (auth, tasks, categories, reports), each with
                     its routes, service and SQL; see backend/README.md
    middleware/      request IDs and logging, security headers, rate limits, errors
    db/  lib/        connection pool and transactions; errors and logging helpers
  tests/             API integration tests against a real test database
frontend/src/
  pages/             Tasks, Report, Login, Register
  components/        task table and form, report calendar, UI primitives
  hooks/  api/       data fetching (TanStack Query) and the typed API client
shared/src/schemas/  validation rules and API types shared by both sides
db/
  migrations/        schema, applied in order by dbmate (source of truth)
  schema.sql         generated snapshot of the current schema
  seeds/             demo data
docs/database/       schema documentation
```

## Getting started

**Prerequisites:** Node.js 24 (see `.nvmrc`) and Docker Desktop.

```bash
npm install
cp .env.example .env            # then set POSTGRES_PASSWORD (and the same in DATABASE_URL)
npm run db:up                   # start PostgreSQL in Docker (bound to localhost only)
npm run db:migrate              # create the tables
npm run db:seed                 # demo data
npm run dev                     # API on :3000, app on http://localhost:5173
```

Log in as `alice@example.com` / `seed-password-123`.

## Commands

| Command                              | What it does                                                  |
| ------------------------------------ | ------------------------------------------------------------- |
| `npm run dev`                        | Build `shared`, then run the API and the app with live reload |
| `npm run check`                      | Lint, typecheck and format check (what CI runs)               |
| `npm test`                           | Migrate the test database, then run the API tests             |
| `npm run build`                      | Production build of every package                             |
| `npm run db:up` / `db:down`          | Start / stop PostgreSQL                                       |
| `npm run db:migrate` / `db:rollback` | Apply / undo migrations                                       |
| `npm run db:new -- name`             | Create a new migration file                                   |
| `npm run db:seed`                    | Replace all data with the demo data                           |
| `npm run db:seed:bulk`               | Add 2,000 extra users and 200,000 tasks, for `EXPLAIN` demos  |
| `npm run db:reset`                   | Delete the database volume and rebuild from scratch           |
| `npm run db:schema:dump`             | Regenerate `db/schema.sql`                                    |

### Running the tests

The tests use their own database and empty it before every test; they refuse to run against a
database whose name doesn't end in `_test`. One-time setup:

```bash
cp .env.test.example .env.test  # set the same user/password as .env
docker compose exec postgres psql -U <POSTGRES_USER> -d cs348 -c "CREATE DATABASE cs348_test;"
npm test
```

## Security

- **SQL injection:** queries are written with `$1, $2, …` placeholders and the values are sent
  separately, so input is never part of the SQL text. Dynamic report filters only add fixed SQL
  fragments. Input is also validated with zod (API) and CHECK constraints (database).
- **Authorization:** every task, category and report query is scoped to the signed-in user's id,
  and a task can only reference its owner's category (composite foreign key).
- **Sessions and CSRF:** `httpOnly`, `SameSite=Lax` session cookie, plus a check that rejects
  state-changing requests the browser marks as cross-site.
- **Hardening:** security headers (CSP, `nosniff`, frame denial), login and sign-up rate limits,
  100 KB body limit, configurable proxy trust (`TRUST_PROXY_HOPS`), no stack traces in responses,
  and passwords and cookies redacted from logs.

## AI Usage

<!-- Draft: edit so it matches what you actually did. Required by the course; also covered in the Stage 3 demo. -->

**Tools used:** Claude (Anthropic), through the Claude app, with access to this repository.

**What the AI assisted with:**

- Reviewing the project against the Stage 2 rubric and planning the remaining work.
- Drafting the schema migration for `categories` and `tasks` (keys, CHECK constraints, the
  composite foreign key) and the seed script.
- Drafting the categories, tasks and report code: SQL queries, API routes, React pages and CSS.
- Finding issues: a stale build of the shared package, CRLF line endings breaking Prettier on
  Windows, lint errors, and layout bugs.
- Writing `docs/database/schema.md` and the demo script.
- A security and code-quality review (security headers, cross-site write check, configurable
  proxy trust, a logout cache leak between users), the backend integration tests, and the UI
  improvements (sortable shared table, report calendar, toasts, confirm dialog).

**How I verified and modified the output:**

- I reviewed every change before committing it myself, one area at a time, and asked for
  explanations of the design decisions (e.g. the composite foreign key, optimistic concurrency
  with `version`, REPEATABLE READ for the report).
- I ran `npm run check` (lint, typecheck, format) and `npm run db:reset` locally, and tested each
  feature in the browser: creating, editing, completing and deleting tasks, and running the report
  before and after a change.
- Migrations and queries were run against a real PostgreSQL database, including bad input that the
  constraints should reject.
- I checked behaviour against the official PostgreSQL documentation (e.g. `ON DELETE SET NULL (column)`,
  `FILTER` aggregates, transaction isolation levels). <!-- keep only what you actually checked -->
- I changed: <!-- e.g. "rejected committing on my behalf", "asked for a UI redesign", ... -->
