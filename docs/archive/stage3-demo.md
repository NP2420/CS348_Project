# Stage 3 demo script (10 minutes at most)

Budget: SQL injection about 4:30, indexes 2:00, transactions 2:00, AI usage 1:00, wrap-up 0:15.
**Do** is what you click or type. **Say** is what to say; [brackets] mean read the number off
your screen.

Rubric order: SQL injection (7%) → indexes (6%) → transactions and isolation (6%) → AI usage (6%).
For each part: **show it happening, then show the code.**

## Before you hit record

```bash
npm run db:up          # Docker Desktop must be running first
npm run db:reset       # fresh tables, all migrations, regular seed
npm run db:seed:bulk   # + 2,000 users and 200,000 tasks, so EXPLAIN uses the indexes
npm run dev
```

- Browser: <http://localhost:5173>, logged in as `alice@example.com` / `seed-password-123`.
- Second terminal, a SQL shell (use the `POSTGRES_USER` from your `.env`):
    ```bash
    docker compose exec postgres psql -U <POSTGRES_USER> -d cs348
    ```
- Editor tabs for sections 2 and 3, in this order:
    1. `db/migrations/20261208000001_add_task_and_session_indexes.sql`
    2. `docs/database/schema.md` (scrolled to **Indexes**)
    3. `backend/src/modules/tasks/tasks.repository.ts`
    4. `backend/src/modules/tasks/tasks.service.ts`
    5. `backend/src/db/transactions.ts`
    6. `backend/src/modules/reports/reports.service.ts`
- Two browser windows side by side, both signed in as Alice on the Tasks page (section 3).
- Zoom the editor, browser and terminal so text is readable in the recording.

---

## 0. Intro (20 s)

> "Planner is a task planner: tasks in categories, a filtered report, and accounts with email
> sign-up. React and TypeScript in the browser, an Express API, and PostgreSQL with hand-written
> SQL. This video covers SQL injection, indexes and transactions."

## 1. SQL injection (2.5 min) — 7%

### Demo

1. **Injection text is stored as data.** On the Tasks page, click **New task**, title:
   `Robert'); DROP TABLE tasks; --` → **Add task**. In psql:
    ```sql
    SELECT title FROM tasks WHERE title LIKE 'Robert%';
    SELECT count(*) FROM tasks;
    ```
    > "The title is stored exactly as typed, and the tasks table is still there. The text never
    > became part of a SQL statement."
2. **Bad filter values never reach SQL.** In the address bar open
   <http://localhost:5173/api/reports/tasks?categoryId=1%20OR%201%3D1>.

    > "The response is a 400 'Category is invalid'. The API checked that the category id is a
    > UUID before any query ran."

    **If it weren't protected,** say what the attack would have done. A vulnerable version pastes
    the value straight into the SQL text:

    ```js
    `SELECT * FROM tasks WHERE user_id = '${userId}' AND category_id = ${categoryId}`;
    ```

    With this URL, the database would receive:

    ```sql
    SELECT * FROM tasks WHERE user_id = 'alice-id' AND category_id = 1 OR 1=1
    ```

    > "`AND` binds tighter than `OR`, so this means '(Alice's tasks in category 1) OR true'.
    > Every row matches, so the report would show every user's tasks. That's SQL injection: the
    > input changed the structure of the query, not just a value in it. Even without the UUID
    > check, my query sends the value as a parameter, so PostgreSQL compares `category_id` to the
    > literal text `'1 OR 1=1'` and rejects it as an invalid UUID. The `OR` is never run as SQL."

3. Delete the Robert task (click it, **Delete**) so it doesn't show up later.

### Code

- `tasks.repository.ts`, `insertTask` (line 40): the statement on lines 47–60 has only `$1`–`$8`
  placeholders; the values go separately in the array on lines 61–70.
    > "The `pg` driver sends the SQL text and the values to PostgreSQL separately (a prepared
    > statement), so a value can never change the structure of the query."
- `reports.queries.ts`, `buildWhere` (line 14; comment on lines 12–13): the report filters change
  from request to request, so the WHERE clause is built at runtime. `add` (lines 19–22) pushes the
  value into `params` and only adds a fixed fragment with its placeholder number (`$2`, `$3`…).
  Line 24 always scopes to the signed-in user. The only text inserted into the SQL on lines 67
  and 95 is that list of fixed fragments.
- `shared/src/schemas/tasks.schema.ts`, `taskFields` (lines 9–28): every request is validated with
  zod before the database: lengths, integer ranges, ISO dates, the status enum, and `z.uuid()` for
  the category (line 27). The same schema checks the form in the browser.
- `transactions.ts`, lines 7–11 and 20–22: the one place a value goes into SQL text is the isolation
  level in `BEGIN` (line 29), and it must be one of three fixed strings first.
- Mention: the database CHECK constraints are a second line of defence, and every query includes
  `user_id = $n` from the session, never from the request, so no request can reach another user's rows.

## 1b. Section 1 pickup (30 s, record separately)

Goes at the end of section 1, in place of the closing line from the first recording.

1. **Do:** Open `backend/src/modules/auth/auth.middleware.ts`, go to line 34 (Ctrl+G, 34) and
   highlight it.

    > **Say:** "The user id in every query comes from the session. Here the middleware looks up the
    > session cookie and sets the request's user id from it."

2. **Do:** Open `backend/src/modules/tasks/tasks.routes.ts` and highlight line 13.

    > **Say:** "Every route reads the user id like this, from the session, never from the request
    > body or the URL. So a request can only ever reach the signed-in user's own rows."

3. **Do:** Open `db/migrations/20261109000001_create_categories_and_tasks.sql` and highlight lines
   26–29.

    > **Say:** "And the database has CHECK constraints as a second line of defence: title and notes
    > lengths, priority one to five, and the estimate up to one day. If a bad value ever got past
    > validation, PostgreSQL would still reject it."

## 2. Indexes (2 min) — 6%

1. **Do:** In psql, run `\d tasks`. Scroll so the **Indexes:** list is on screen.

    > **Say:** "Next, indexes. This is the tasks table. So the timings mean something, I loaded a
    > bulk seed: 2,000 users and about 200,000 tasks. Besides the primary key, I added two indexes
    > for this stage: tasks_user_due_idx and tasks_category_user_idx."

2. **Do:** Paste and run:

    ```sql
    EXPLAIN ANALYZE
    SELECT t.id, t.title
    FROM tasks t
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE t.user_id = (SELECT id FROM users WHERE email = 'alice@example.com')
    ORDER BY t.due_at NULLS LAST, t.priority DESC, t.created_at;
    ```

    Highlight the line that names `tasks_user_due_idx`, then the `Execution Time` line.

    > **Say:** "This is the query behind the Tasks page: one user's tasks, sorted by due date. The
    > plan uses tasks_user_due_idx, and it runs in [read the execution time] milliseconds."

3. **Do:** Run the first three lines:

    ```sql
    BEGIN;
    DROP INDEX tasks_user_due_idx;
    DROP INDEX tasks_category_user_idx;
    ```

    > **Say:** "To show the difference, I'll drop both indexes inside a transaction. In PostgreSQL
    > even DROP INDEX can be rolled back, so nothing is lost."

    **Do:** Press ↑ until the EXPLAIN ANALYZE comes back and run it again. Highlight
    `Seq Scan on tasks`, `Rows Removed by Filter`, and `Execution Time`.

    > **Say:** "Without the index, PostgreSQL reads the whole table and throws away almost every
    > row to find Alice's tasks. That's [new time] milliseconds instead of [old time], and it gets
    > slower with every user who signs up."

    **Do:** Run `ROLLBACK;`

    > **Say:** "Rolled back, so the indexes are back."

    Don't click around the app while this transaction is open: the DROP locks the tasks table
    until `ROLLBACK`.

4. **Do:** Open `db/migrations/20261208000001_add_task_and_session_indexes.sql` and highlight lines
   7–8.

    > **Say:** "Here's the migration. tasks_user_due_idx is on user id, due date, priority and
    > created at. User id comes first because every task query is for one user. Due date is next
    > because the Report page filters on a due-date range. Priority and created at match the ORDER
    > BY, so rows come out already sorted. It supports the task list on the Tasks page, and both
    > report queries on the Report page: the rows and the totals."

5. **Do:** Highlight lines 13–14.

    > **Say:** "tasks_category_user_idx is for deleting a category. The foreign key sets the
    > category to null on that category's tasks, so PostgreSQL has to find them. On this data that
    > went from about 84 milliseconds to under one. The report's category filter can use it too."

6. **Do:** Highlight lines 18–21.

    > **Say:** "I also replaced a sessions index. The old one skipped revoked sessions, so the
    > cleanup job that deletes old sessions couldn't use it. The new one is on expires_at."

7. **Do:** Open `docs/database/schema.md`, scroll to **Indexes**, and scroll slowly through the
   table.

    > **Say:** "The schema doc lists every index with the query and the page it serves. That
    > includes the ones that come with constraints: the unique index on category names, used by the
    > category drop-downs; the unique email index, used at login; and the sessions primary key,
    > used on every signed-in request."

## 3. Transactions and isolation levels (2 min) — 6%

**Setup:** two browser **windows** side by side (call them A and B), both on the Tasks page. Not two
tabs: the app reloads its data when a tab becomes visible again, so a second tab would pick up the
first save and never conflict. Windows side by side both stay visible.

Say the levels as "read committed", "repeatable read" and "serializable".

1. **Do:** In window A, click a task (for example **Laundry**) to open it. In window B, click the
   same task.

    > **Say:** "Now transactions. First a concurrency problem: two windows editing the same task.
    > Both have it open."

2. **Do:** In window A, change **Priority** to 5 and click **Save changes**.

    > **Say:** "Window A changes the priority and saves."

3. **Do:** In window B, add " edited" to the title and click **Save changes**. Point at the error.

    > **Say:** "Window B still has the old version. When it saves, it gets 'This task was changed
    > since you loaded it.' Without this check, B's save would silently undo A's change. That's
    > called a lost update."

4. **Do:** Open `backend/src/modules/tasks/tasks.repository.ts`, go to line 87, and highlight lines
   110–113.

    > **Say:** "Each task has a version number. The update only matches if the version is still
    > the one the form loaded, and it adds one to the version. If someone saved first, no row
    > matches."

5. **Do:** Open `backend/src/modules/tasks/tasks.service.ts` and highlight lines 34–41.

    > **Say:** "When nothing matches, the service checks whether the task exists. If it doesn't, or
    > it belongs to someone else, that's a 404. Otherwise it's a 409 conflict, the message we just
    > saw. This is optimistic concurrency. It's a single UPDATE, which is atomic on its own, so the
    > default read committed level is enough, and nothing stays locked while someone has the form
    > open."

6. **Do:** Open `backend/src/db/transactions.ts`. Highlight lines 16–19, then line 29, line 33, and
   line 38. Then highlight lines 7–11 and 20–22.

    > **Say:** "When several statements must succeed or fail together, I use withTransaction. It
    > begins a transaction at the chosen isolation level, runs the work, and commits. If anything
    > throws, it rolls back, so either everything happens or nothing does. For example, using a
    > password-reset link marks the link as used, sets the password and starts a session in one
    > transaction. If any step fails, the link isn't used up. The default level is read committed:
    > each statement sees what was committed before that statement started. The isolation level is
    > the one value that goes straight into SQL text, so it's checked against these three fixed
    > strings first."

7. **Do:** Open `backend/src/modules/reports/reports.service.ts`, highlight lines 12–20, then point
   at `"REPEATABLE READ"` on line 20.

    > **Say:** "The report is where I use a stronger level. It runs two queries: the task rows and
    > the totals. Under read committed, a task could change between them, and the totals wouldn't
    > match the rows on screen. Repeatable read makes every query in the transaction see the same
    > snapshot."

8. **Do:** In psql, run:

    ```sql
    BEGIN ISOLATION LEVEL REPEATABLE READ;
    SELECT count(*) FROM tasks
    WHERE user_id = (SELECT id FROM users WHERE email = 'alice@example.com');
    ```

    > **Say:** "Here's that in psql. I start a repeatable read transaction and count Alice's tasks:
    > [read the count]."

    **Do:** In window A, click **New task**, title `Snapshot test`, click **Add task**. Back in
    psql, press ↑ and run the same SELECT.

    > **Say:** "I just added a task in the app, but inside the transaction the count is still
    > [same count], because it keeps reading the same snapshot."

    **Do:** Run `COMMIT;`, then press ↑ and run the SELECT again.

    > **Say:** "After commit, a new query sees [count + 1]."

9. **Do:** Stay on psql.

    > **Say:** "I don't use serializable. Each user only works with their own rows, and the real
    > conflicts, the same task saved twice or the same link used twice, are already handled by the
    > version check and by single UPDATE statements. Serializable would add retries without
    > preventing anything extra."

After recording, delete the `Snapshot test` task.

## 4. AI usage (1 min) — 6%

Your own words; see **AI Usage** in `README.md`.

## 5. Wrap-up (15 s)

**Do:** Switch back to the app's Tasks page.

> **Say:** "To sum up: parameterized queries and validation protect against SQL injection; the
> indexes were chosen from the real queries and checked with EXPLAIN ANALYZE; and transactions keep
> related writes together, with repeatable read for the report and a version check for concurrent
> edits. Thanks for watching."

---

## If something goes wrong while recording

| Symptom                                        | Fix                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `ECONNREFUSED ...:5432` in the backend log     | Docker isn't running: start Docker Desktop, `npm run db:up`                    |
| EXPLAIN shows `Seq Scan` with the index there  | Bulk data missing: `npm run db:seed:bulk` (it runs `ANALYZE` at the end)       |
| The app hangs during the index demo            | The `BEGIN … DROP INDEX` transaction is still open: run `ROLLBACK;`            |
| `relation "tasks_user_due_idx" does not exist` | You committed instead of rolling back: `npm run db:reset`, then bulk seed      |
| Window B saves without a conflict              | B reloaded the task (it was a tab, or was hidden). Use two visible windows     |
| psql count changes before `COMMIT`             | The transaction ended early (an error or a stray `;`): `ROLLBACK;`, start over |
| Page shows old data                            | Hard refresh (Ctrl+Shift+R)                                                    |
