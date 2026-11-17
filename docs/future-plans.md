# Future plans

Ideas that came up during development but aren't needed yet. Nothing here is scheduled.

## Features

- **Category folders:** optionally group categories into folders.

## Frontend

- **Split `index.css` by component:** it is one 2,000+ line file. Keep the colour variables,
  reset, base form controls and dark mode in a small global file, and move component styles
  next to their components (`TaskTable.css`, `TaskPanel.css`, ...), or use CSS Modules to
  scope class names. Do it as its own change: rule order matters (later rules override
  earlier ones) and the narrow-screen rules sit far from what they override, so check the
  app in light and dark mode afterwards.
- **Frontend tests:** there are none yet, so CI can't catch frontend regressions.
    - Unit tests with Vitest for pure logic, starting with `changedFields` and `unsavedChanges`
      in `components/tasks/task-form-values.ts`.
    - A few Playwright end-to-end tests for the main flows: log in, create a task, edit one,
      and unsaved drafts (kept on click-away, cleared on Cancel, save and reload).
    - While setting up Vitest, load `.env.test` in `backend/vitest.setup.ts` without `dotenv`
      (the rest of the repo uses `--env-file`), then drop `dotenv` from the backend.
- **Error boundary:** a render error currently unmounts the whole app and leaves a blank page.
  Add a route `errorElement` (React Router) or a top-level boundary with a reload button.

## Security

- **IP-only login limit:** cap failed logins per IP across all emails (stops one IP trying a
  common password against many accounts). The current limiter keys on IP + email.
- **Per-account login limit:** cap failed logins per email across all IPs. Trade-off: anyone
  could lock a real user out by failing logins on their email.
- **Common-password check** at sign-up.
- **Narrower CSRF check:** also compare the `Origin` header against the app's own origin.

## Deployment

These only matter once the app runs behind a proxy or on more than one server.

- **Trusted request IDs:** accept an incoming `X-Request-Id` only from a trusted proxy
  (`TRUST_PROXY_HOPS > 0`); today the server always generates its own.
- **Shared rate-limit store** (e.g. Redis) so limits apply across instances; the default store
  is in memory.
- **Separate health checks:** a liveness check that doesn't touch the database, and a readiness
  check (today's `/api/health`) that does.
- **Graceful shutdown on fatal errors:** route uncaught exceptions through the normal shutdown
  instead of exiting immediately.

## Database

- **Sessions index:** `sessions_active_idx` serves neither the session lookup nor the
  expired-session cleanup; replace it with an index on `expires_at` if cleanup gets slow.
