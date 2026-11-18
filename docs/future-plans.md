# Future plans

Ideas that came up during development but aren't needed yet, and aren't scheduled.

## Features

- **Category folders:** optionally group categories into folders.
- **Themes:** a user setting for colour themes. `archive/oauth-main` had presets in
  `frontend/src/lib/theme-presets.ts`.
- **Download my data:** export the account and its tasks as JSON (the GDPR access right).
- **Account settings page:** change your name, email (verified again by a link) and password
  while signed in. Today a password can only be changed through "Forgot password".
- **Delete-account button:** `DELETE /api/auth/me` and `useDeleteAccount` exist, but no screen
  uses them yet, so the Privacy Policy tells people to email instead. Add the button (with a
  confirmation) on the settings page and update the policy.
- **Re-accept new Terms:** when `TERMS_VERSION` changes, ask signed-in users to accept the new
  version before continuing. Accounts created before the Terms existed have no acceptance
  recorded. See [legal.md](legal.md).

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
- **Narrower CSRF check:** also compare the `Origin` header against the app's own origin.
- **Two-factor sign-in or passkeys:** the largest remaining gain in account security.
- **Bot protection on sign-up** (e.g. Cloudflare Turnstile, free): sign-up emails whatever
  address is typed in, so once deployed a bot could use it to spam inboxes. Rate limits only
  slow that down.

## Deployment

These only matter once the app is deployed; most only once it runs behind a proxy or on more
than one server.

- **Verified sending domain:** Resend only delivers to other people once you verify a domain you
  control (it gives you SPF and DKIM records to add), and `EMAIL_FROM` uses it. Free plan: 3,000
  emails a month, 100 a day.
- **Email queue with retries:** emails are sent in the background, but a failed one is only
  logged, and one in flight is lost if the server stops. A job queue (e.g. pg-boss, which uses
  the existing Postgres) would retry them.
- **Trusted request IDs:** accept an incoming `X-Request-Id` only from a trusted proxy
  (`TRUST_PROXY_HOPS > 0`); today the server always generates its own.
- **Shared rate-limit store** (e.g. Redis) so limits apply across instances; the default store
  is in memory.
- **Error monitoring** (e.g. Sentry), so crashes raise an alert instead of only reaching the
  logs.
- **Separate health checks:** a liveness check that doesn't touch the database, and a readiness
  check (today's `/api/health`) that does.
- **Graceful shutdown on fatal errors:** route uncaught exceptions through the normal shutdown
  instead of exiting immediately.

## Database

- **Sessions index:** `sessions_active_idx` serves neither the session lookup nor the
  expired-session cleanup; replace it with an index on `expires_at` if cleanup gets slow.
