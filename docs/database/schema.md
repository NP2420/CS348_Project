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

## Deferred to Stage 3

- Query indexes for the report, the task list and the category drop-down (chosen against the
  real queries with `EXPLAIN ANALYZE`).
- Transactions and isolation levels for concurrent edits (uses `version`).
