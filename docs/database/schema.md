# Database design

PostgreSQL 17. Migrations in `db/migrations/` are the source of truth; `db/schema.sql` is a
generated snapshot (`npm run db:schema:dump`).

## Relationships

```
users 1 ──< sessions
users 1 ──< auth_tokens
users 1 ──< categories
users 1 ──< tasks >── 0..1 categories
```

- A user has many sessions, emailed link tokens, categories and tasks.
- A task belongs to exactly one user and to zero or one category.
- Every foreign key to `users` is `ON DELETE CASCADE`: deleting an account removes all its data.

## Tables

### users

| Column            | Type        | Key / constraint                                              |
| ----------------- | ----------- | ------------------------------------------------------------- |
| **id**            | uuid        | **PK**                                                        |
| email             | citext      | UNIQUE (case-insensitive)                                     |
| password_hash     | text        | argon2 hash, never the password; null until sign-up finished  |
| display_name      | text        | CHECK 1–100 characters after trim                             |
| timezone          | text        | default `America/Indiana/Indianapolis`                        |
| email_verified_at | timestamptz | set when the password is chosen from the emailed link         |
| terms_version     | text        | Terms/Privacy version agreed to at sign-up                    |
| terms_accepted_at | timestamptz | CHECK set together with `terms_version` (both null if before) |
| created_at        | timestamptz |                                                               |
| updated_at        | timestamptz | maintained by trigger                                         |

Sign-up asks for name and email only; the password is chosen from the emailed link, which also
verifies the address. CHECK `users_password_iff_verified`: an account has a password exactly when
its email is verified, so an address nobody has proven can't be signed in to. Accounts that
existed before this were marked verified. Sign-ups not finished within 7 days, with no valid
link left, are deleted by the server's cleanup job.

### sessions

| Column         | Type        | Key / constraint                                   |
| -------------- | ----------- | -------------------------------------------------- |
| **token_hash** | text        | **PK**; SHA-256 hex of the cookie token (64 chars) |
| user_id        | uuid        | **FK → users.id** ON DELETE CASCADE                |
| expires_at     | timestamptz | CHECK `expires_at > created_at`                    |
| created_at     | timestamptz |                                                    |
| revoked_at     | timestamptz | set on logout                                      |

Only the hash of the session token is stored, so a leaked database can't be used to log in.

### auth_tokens

Single-use links sent by email: confirming an address and resetting a password.

| Column         | Type               | Key / constraint                               |
| -------------- | ------------------ | ---------------------------------------------- |
| **token_hash** | text               | **PK**; SHA-256 hex of the token in the link   |
| user_id        | uuid               | **FK → users.id** ON DELETE CASCADE            |
| purpose        | auth_token_purpose | enum `verify_email` / `reset_password`         |
| expires_at     | timestamptz        | CHECK `expires_at > created_at`                |
| created_at     | timestamptz        |                                                |
| used_at        | timestamptz        | set when the link is used; a used link is dead |

Index on `(user_id, purpose)`: sending a new link deletes the user's unused links for that
purpose, so only the newest one works. Like sessions, only the hash is stored.

### categories

| Column     | Type        | Key / constraint                                      |
| ---------- | ----------- | ----------------------------------------------------- |
| **id**     | uuid        | **PK**                                                |
| user_id    | uuid        | **FK → users.id** ON DELETE CASCADE                   |
| name       | text        | CHECK 1–50 characters; unique per user, ignoring case |
| color      | text        | CHECK hex `#RRGGBB`                                   |
| created_at | timestamptz |                                                       |

Extra keys:

- `UNIQUE (id, user_id)`: lets `tasks` reference a category together with its owner (below).
- Unique index on `(user_id, lower(name))`: a user can't have both "Chemistry" and "chemistry".
  Uniqueness on an expression must be an index rather than a table constraint.

Categories populate the category drop-downs on the Tasks and Report pages; nothing is hard-coded.

### tasks

The central table. Requirement 1 (insert/update/delete) and Requirement 2 (filtered report) both
use it.

| Column       | Type        | Key / constraint                                                   |
| ------------ | ----------- | ------------------------------------------------------------------ |
| **id**       | uuid        | **PK**                                                             |
| user_id      | uuid        | **FK → users.id** ON DELETE CASCADE                                |
| category_id  | uuid        | nullable; **FK (category_id, user_id) → categories (id, user_id)** |
| title        | text        | CHECK 1–200 characters after trim                                  |
| notes        | text        | CHECK ≤ 2000 characters                                            |
| priority     | smallint    | CHECK 1–5, default 3                                               |
| est_minutes  | integer     | CHECK 1–1440 (one day)                                             |
| due_at       | timestamptz |                                                                    |
| status       | task_status | enum `todo` / `in_progress` / `done`                               |
| completed_at | timestamptz | CHECK set exactly when status is `done`                            |
| version      | integer     | starts at 1, +1 on every update                                    |
| created_at   | timestamptz |                                                                    |
| updated_at   | timestamptz | maintained by trigger                                              |

## Design decisions

- **Composite foreign key for category ownership.** `tasks (category_id, user_id)` references
  `categories (id, user_id)`, so the database itself rejects a task that points at another user's
  category. A plain `category_id → categories.id` key would only check that the category exists.
- **`ON DELETE SET NULL (category_id)`.** Deleting a category keeps its tasks and just
  un-categorizes them. The column list (PostgreSQL 15+) matters: a plain `SET NULL` on a
  composite key would also try to null `user_id`, which is `NOT NULL`.
- **CHECK constraints as a backstop.** The API validates input first (zod schemas in `shared/`),
  but priority range, blank titles, color format and the `status`/`completed_at` rule are also
  enforced in the database, so bad data can't get in through any path.
- **`version` column.** Incremented on every update. Stage 3 uses it for optimistic concurrency:
  an edit includes the version it read, and a stale edit is rejected instead of silently
  overwriting a newer one.
- **UUID primary keys.** IDs appear in URLs (`/tasks/:id`); random UUIDs don't reveal how many rows
  exist or let anyone guess another user's IDs. Every query is also scoped by `user_id`.
- **`updated_at` trigger.** One shared `set_updated_at()` function keeps `updated_at` correct
  without relying on every query to remember it.
- **Enum for status.** A fixed, small set of values; the enum rejects typos and documents the
  allowed values in the schema.

## Indexes

Every index below backs a specific query in the app. The two `tasks` indexes and the session
expiry index were added in `20261208000001_add_task_and_session_indexes.sql`, after checking the
real queries with `EXPLAIN ANALYZE` on 200,000 tasks (`npm run db:seed:bulk`).

| Index                               | Columns                                              | Query it serves                                                                                                                                    | Where it's used                                                                      |
| ----------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `tasks_user_due_idx`                | `tasks (user_id, due_at, priority DESC, created_at)` | `listTasksForUser`, `findReportTasks`, `summarizeReportTasks`: `WHERE user_id = $1 [AND due_at BETWEEN …]`, ordered by due date, priority, created | Tasks page list; Report page rows and totals; deleting an account (cascade to tasks) |
| `tasks_category_user_idx`           | `tasks (category_id, user_id)`                       | The `ON DELETE SET NULL (category_id)` action, which finds the category's tasks; the report's category filter                                      | Deleting a category in the Categories panel; Report filter by category               |
| `tasks_pkey`                        | `tasks (id)`                                         | `updateTaskIfVersionMatches`, `deleteTaskForUser`: `WHERE id = $1 AND user_id = $2`                                                                | Editing, completing and deleting a task                                              |
| `categories_user_name_key` (unique) | `categories (user_id, lower(name))`                  | `listCategoriesForUser`: `WHERE user_id = $1 ORDER BY lower(name)`; also rejects duplicate names                                                   | Category drop-downs (task form, report filters), Categories panel                    |
| `categories_id_user_key` (unique)   | `categories (id, user_id)`                           | Target of the composite foreign key from `tasks`; `WHERE id = $1 AND user_id = $2` when renaming or deleting                                       | Categories panel; every task insert/update checks the foreign key with it            |
| `categories_pkey`                   | `categories (id)`                                    | `LEFT JOIN categories c ON c.id = t.category_id`                                                                                                   | Category name on every task row                                                      |
| `users_email_key` (unique)          | `users (email)`                                      | `findUserByEmail`                                                                                                                                  | Login, sign-up, forgot password                                                      |
| `users_pkey`                        | `users (id)`                                         | `findUserById`, profile and password updates                                                                                                       | `GET /api/auth/me` on every page load, Settings                                      |
| `sessions_pkey`                     | `sessions (token_hash)`                              | `findValidSession`                                                                                                                                 | Every signed-in request (`requireAuth`)                                              |
| `sessions_user_id_idx`              | `sessions (user_id)`                                 | `revokeSessionsForUser`, `revokeOtherSessions`                                                                                                     | Password reset and change (sign out other devices), account deletion                 |
| `sessions_expires_at_idx`           | `sessions (expires_at)`                              | `deleteExpiredSessions`: `WHERE expires_at < now() - 30 days`                                                                                      | Cleanup job, every 6 hours                                                           |
| `auth_tokens_pkey`                  | `auth_tokens (token_hash)`                           | `findActiveAuthToken`, `consumeAuthToken`                                                                                                          | Opening an emailed sign-up or reset link                                             |
| `auth_tokens_user_id_purpose_idx`   | `auth_tokens (user_id, purpose)`                     | `replaceAuthToken` deletes the user's older links for that purpose                                                                                 | Resending a sign-up link, forgot password                                            |

Measured on 200,000 tasks across 2,001 users (`EXPLAIN ANALYZE`, local PostgreSQL):

| Query                                               | Before                                         | After                                                                           |
| --------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------- |
| Task list for one user                              | Parallel sequential scan of all tasks, 12.3 ms | Index scan on `tasks_user_due_idx`, 2.3 ms                                      |
| Report rows, due in the next 14 days, priority ≥ 4  | Sequential scan, 15.7 ms                       | Index scan; the due-date range and priority are in the index condition, 0.02 ms |
| Report totals                                       | Sequential scan, 13.4 ms                       | Index scan, 0.03 ms                                                             |
| Deleting a category (foreign key action on `tasks`) | 83.7 ms                                        | 0.7 ms                                                                          |
| Expired-session cleanup                             | Sequential scan                                | Index scan on `sessions_expires_at_idx`                                         |

Notes:

- **Column order matters.** `user_id` comes first because every task query is scoped to one user.
  `due_at` next serves the report's date range, and the rest match the `ORDER BY`. That lets
  PostgreSQL read one user's tasks in list order without sorting. For a user with only dozens of
  tasks it usually still sorts, because sorting a few rows is cheap.
- **The old `sessions_active_idx`** was partial (`WHERE revoked_at IS NULL`), so the cleanup job,
  which deletes revoked sessions too, couldn't use it, and the login lookup already uses the
  primary key. It was replaced by a plain index on `expires_at`.
- **Not indexed on purpose:** `auth_tokens.expires_at` (the table holds only unused links for a
  short time), and `users.email_verified_at` (the abandoned sign-up cleanup runs every 6 hours on a small
  set). Every index slows writes slightly and takes space, so only queries that matter get one.
- With only the regular seed data (about 25 tasks), PostgreSQL scans the table instead of using
  these indexes, because that is cheaper on a tiny table. Run `npm run db:seed:bulk` to see them used.

## Transactions and concurrency

`withTransaction` in `backend/src/db/transactions.ts` runs a function inside
`BEGIN ISOLATION LEVEL …` / `COMMIT`, rolls back on any error, and only accepts the three
PostgreSQL levels from an allowlist. The default is READ COMMITTED.

| Where                                                           | Isolation level | Why                                                                                                                                |
| --------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Task report (`getTaskReport`)                                   | REPEATABLE READ | The rows and the totals are two queries; one snapshot means the totals always match the rows, even if a task changes between them. |
| Finishing sign-up, resetting a password (`setPasswordFromLink`) | READ COMMITTED  | Use the link, set the password, sign out other sessions and start a new one: all or nothing.                                       |
| Registering (`registerUser`)                                    | READ COMMITTED  | Create the account and its sign-up link together, or refresh an unfinished sign-up and its link.                                   |
| Changing the password (`changePassword`)                        | READ COMMITTED  | New password and signing out the other sessions together.                                                                          |
| Deleting the account (`deleteAccount`)                          | READ COMMITTED  | Revoke sessions and delete the user together.                                                                                      |

**Concurrent edits to the same task (optimistic concurrency).** Each task has a `version`. An
edit sends the version it loaded, and the update only matches `WHERE id = $1 AND user_id = $2 AND
version = $3`, setting `version = version + 1`. If someone else (another tab, another device)
saved first, no row matches and the API returns 409 instead of silently overwriting their change.
This is a single atomic `UPDATE`, so it is safe under READ COMMITTED without holding locks while a
person edits. `SELECT … FOR UPDATE` would block the second editor instead, and a web form can stay
open for minutes.

**Single-use links under concurrency.** `consumeAuthToken` marks a link used with one `UPDATE …
WHERE used_at IS NULL … RETURNING`. If two requests race with the same link, PostgreSQL's row lock
lets only one of them match, so a reset link can't be used twice.

**Why not SERIALIZABLE everywhere.** Each user only reads and writes their own rows, and the
conflicts that do happen (two edits of one task, two uses of one link) are handled by the
conditions above. SERIALIZABLE would add retry handling for serialization failures without
preventing anything extra here.
