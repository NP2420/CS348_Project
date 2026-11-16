# Backend

Express 5 + TypeScript API over PostgreSQL (raw parameterized SQL with `pg`).

## Structure

The backend is a modular monolith: code is grouped by feature, and each feature keeps a
light route → service → repository layering inside it.

```
src/
  modules/
    auth/         register, login, logout, sessions, the current user, requireAuth
    tasks/        task CRUD with optimistic concurrency (version)
    categories/   category CRUD
    reports/      the filtered task report (read-only)
  middleware/     cross-cutting HTTP concerns: request IDs, request logging, security
                  headers, CSRF check, rate limits, error handling
  db/             connection pool, transactions, the Executor type
  lib/            errors, logger, Postgres error helpers
  config/         validated environment configuration
  types/          global type augmentations (express.d.ts)
  app.ts          builds the Express app and mounts each module's router
  server.ts       starts the server and schedules session cleanup
tests/            API integration tests against a real test database
```

Inside a module, files are named by role:

| File              | Role                                                                        |
| ----------------- | --------------------------------------------------------------------------- |
| `*.routes.ts`     | HTTP only: validate input with the shared zod schemas, call down, send JSON |
| `*.service.ts`    | logic that spans queries (404 vs 409, transactions); takes plain inputs     |
| `*.repository.ts` | the module's SQL; every value is a `$n` parameter                           |
| `*.queries.ts`    | read-only SQL (reports)                                                     |
| `*.types.ts`      | row and input types for the module                                          |
| `*.middleware.ts` | Express middleware that belongs to the module (`requireAuth`)               |

## Module rules

1. **Each module owns its repositories and is the only one that writes its tables.** Other
   modules go through its service, routes, middleware or types, not its repository.
2. **Not every module needs a service.** If a route only forwards to one query, it calls the
   repository directly (categories does this). Add a service when real logic appears.
3. **Reports is a read model.** It may query other modules' tables and use their types and the
   shared task projection (`tasks/task.columns.ts`), but it never writes.
4. **Services don't see Express.** No `req`/`res` below the routes; HTTP details stay in routes
   and middleware.
5. **Shared code doesn't depend on modules.** `db/`, `lib/`, `config/` and `middleware/` never
   import from `modules/`.
6. **`app.ts` and `server.ts` are composition roots** and may import from any module (for
   example, `server.ts` uses the session cleanup query).

Any other exception should be justified and noted here.
