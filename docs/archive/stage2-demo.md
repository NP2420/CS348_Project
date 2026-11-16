# Stage 2 demo script (target: ~10 minutes)

Rubric order: design (10%) → Requirement 1 (25%) → Requirement 2 (25%) → UI built from DB data (5%).
For every requirement: **show it working, then show the code that does it.**

## Before you hit record

```bash
npm run db:up          # Docker Desktop must be running first
npm run db:reset       # fresh tables + seed; due dates are relative to today
npm run dev
```

- Browser: <http://localhost:5173>, logged in as `alice@example.com` / `seed-password-123`.
- Second terminal, a SQL shell (use the `POSTGRES_USER` from your `.env`):
    ```bash
    docker compose exec postgres psql -U <POSTGRES_USER> -d cs348
    ```
- Editor tabs open, in this order:
    1. `db/migrations/20261109000001_create_categories_and_tasks.sql`
    2. `docs/database/schema.md`
    3. `backend/src/modules/tasks/tasks.routes.ts`
    4. `backend/src/modules/tasks/tasks.service.ts`
    5. `backend/src/modules/tasks/tasks.repository.ts`
    6. `backend/src/modules/reports/reports.queries.ts`
    7. `backend/src/modules/reports/reports.service.ts`
    8. `shared/src/schemas/reports.schema.ts`
    9. `backend/src/modules/categories/categories.repository.ts`
    10. `frontend/src/components/categories/CategorySelect.tsx`
- Zoom the editor and browser so text is readable in the recording.

---

## 0. Intro (30 s)

> "This is a task planner. Users sign in, manage tasks in categories, and run filtered
> reports. Stack: React + TypeScript frontend, Express + TypeScript API, PostgreSQL, raw SQL
> with parameterized queries. The backend is split by feature under `backend/src/modules`:
> routes, then a service, then a repository that holds the SQL."

## 1. Database design (1.5 min) — 10%

Open `docs/database/schema.md` (relationship sketch at the top), then the migration.

- **Four tables:** `users`, `sessions`, `categories`, `tasks`.
- **Primary keys:** UUID `id` on users / categories / tasks; `sessions` is keyed by the token hash.
- **Foreign keys:** every table → `users(id)` with `ON DELETE CASCADE`.
- **The interesting one** (migration lines 43–46): `tasks (category_id, user_id) → categories (id, user_id)`.
    > "A composite foreign key: the database itself guarantees a task can only use a category that
    > belongs to the same user. `ON DELETE SET NULL (category_id)` un-categorizes tasks when their
    > category is deleted, without touching `user_id`."
- **CHECK constraints:** priority 1–5, non-blank title, hex color; lines 49–50
  `tasks_completed_matches_status` — `completed_at` is set exactly when the status is done.
- Lines 20–21: unique index on `(user_id, lower(name))` — no duplicate category names per user, ignoring case.

## 2. Requirement 1: insert / update / delete (3.5 min) — 25%

### Demo (Tasks page + psql)

1. **Insert.** Click **New task**. In the side panel: title _Practice titration curves_,
   Category **Chemistry**, Priority **5 (highest)**, Due date 3 days from today, Estimate **90** → **Add task**.
    ```sql
    SELECT title, priority, status, version, completed_at
    FROM tasks WHERE title = 'Practice titration curves';
    ```
    > "Version 1, not completed."
2. **Update.** Click the task's row (it opens the **Edit task** panel), change Priority to **3**,
   **Save changes**. Then tick the task's checkbox to mark it done. Re-run the SELECT.
    > "Version is now 3 — every update bumps it — and `completed_at` was set because the status is done."
3. **Delete.** Click the row again, then **Delete** in the panel (there is no confirm dialog; an
   **Undo** toast appears, so don't click it). Re-run the SELECT → 0 rows.
   If Done tasks are hidden, the row disappears from the **Open** filter; use **All** to see it.

### Code

- `tasks.routes.ts` — POST (line 21), PUT (30), DELETE (40). Every route is behind `requireAuth` (line 10);
  `userId` comes from the session, never from the request. Input is checked with the shared zod
  schema before any SQL runs.
- `tasks.repository.ts`
    - **Insert** (`insertTask`, line 41; the statement is lines 51–59): every value is a `$n` parameter.
      The CTE (`WITH t AS (INSERT … RETURNING *)`) joins in the category name so the response matches the list.
    - **Update** (`updateTaskIfVersionMatches`, line 91): `WHERE id = $1 AND user_id = $2 AND version = $3`
      (lines 115–117) and `version = version + 1` (line 114).
        > "`user_id` means you can only change your own tasks. `version` is optimistic concurrency:
        > if someone saved in between, zero rows match."
    - **Delete** (`deleteTaskForUser`, line 163; the statement is lines 170–172): `WHERE id = $1 AND user_id = $2`.
- `tasks.service.ts`, `updateTask` (lines 21–42) — if an update matched nothing: the task doesn't
  exist for you → 404 (line 36); it exists → it was changed since you loaded it → 409 (lines 39–41).
- _(Optional, 20 s)_ Open the same task in two tabs, save in both → the second shows
  "This task was changed since you loaded it."

## 3. Requirement 2: filter + report, before and after (3.5 min) — 25%

### Demo

1. **Report** page → click **Filters** to expand them. Set **Priority from 4**, **Priority to 5**,
   **Category: Chemistry** → **Run report**, then switch to **Table** (top right).
    > "Three tasks: Redo problem set 3, Lab report: titration, Study for midterm 2. 6 h 30 min of
    > work, average priority 4.7."
    > (Optionally show a second range: set **Due from / Due to** around the next week, run, then **Reset** and re-enter the three filters.)
2. **Change data.** Go to **Tasks**, click **Read chapter 7** (Chemistry, priority 2), set Priority to **5** → **Save changes**.
3. **After.** Click **Report**. The filters are still applied (the Filters badge shows 3) and the report reloads.
    > "Now four tasks and 7 h 15 min, average 4.8. Read chapter 7 entered the report because its
    > priority is now in range."
    > Point at the "Generated …" time to show it's a fresh result.

### Code

- `reports.queries.ts` — `buildWhere` (line 18):
    > "The report starts with `t.user_id = $1`, then adds one condition per filter that's set
    > (line 29 for the user, then lines 31–54 for priority, category, status and due dates). Only fixed SQL text is added to the query; each value the user picked goes into
    > the parameter array and is referenced as `$2`, `$3`… so user input never becomes SQL."
- `summarizeReportTasks` (line 82): totals computed by the database — `count(*)`, `sum(est_minutes)`,
  `avg(priority)`, and `count(*) FILTER (WHERE …)` for done/overdue (lines 92–98).
- `reports.service.ts`, `getTaskReport` (line 16; comment on lines 12–15): both queries run in one **REPEATABLE READ** transaction, so the
  rows and the totals come from the same snapshot.
- `shared/src/schemas/reports.schema.ts`, `taskReportQuery` (line 15): the same filter rules are checked in
  the browser and the API (e.g. min priority can't exceed max). Show it: set Priority from **5** and Priority to **2** → error.

## 4. UI built from the database (1.5 min) — 5%

### Demo

1. Open the **Category** drop-down (New task panel or Report filters) → Calculus, Chemistry, CS 348, Personal, Work.
2. In psql:
    ```sql
    INSERT INTO categories (user_id, name)
    SELECT id, 'Spanish' FROM users WHERE email = 'alice@example.com';
    ```
3. Reload the page → **Spanish** appears in both drop-downs. Nothing is hard-coded.

### Code

- `categories.repository.ts`, `listCategoriesForUser` (line 12): `SELECT id, name, color FROM categories WHERE user_id = $1 ORDER BY lower(name), id`.
- `categories.routes.ts` line 20: `GET /api/categories`.
- `CategorySelect.tsx` (lines 28–33): the dropdown options are built by mapping over the API result
  (`useCategories()`; comment on line 15: nothing is hard-coded). Used by the task form and the report filters.

## 5. Wrap-up (15 s)

> "That's the schema, insert/update/delete on tasks, a filtered report shown before and after a
> change, and drop-downs built from the database."

---

## If something goes wrong while recording

| Symptom                                    | Fix                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------- |
| `ECONNREFUSED ...:5432` in the backend log | Docker isn't running: start Docker Desktop, `npm run db:up`          |
| Report numbers differ from the script      | Data was changed: `npm run db:reset`, log in again                   |
| "Spanish" already exists (unique error)    | `DELETE FROM categories WHERE name = 'Spanish';` or pick `'History'` |
| Practice titration curves left behind      | `npm run db:reset`; otherwise the report's "before" numbers are off  |
| Page shows old data                        | Hard refresh (Ctrl+Shift+R)                                          |
