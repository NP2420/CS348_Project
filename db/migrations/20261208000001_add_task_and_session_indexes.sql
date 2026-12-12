-- migrate:up

-- The task list and the task report both filter on one user and sort by
-- due_at NULLS LAST, priority DESC, created_at. With the columns in that order, the index finds
-- one user's tasks and can return them already sorted, and the report's due-date range and
-- priority filters narrow the scan. Deleting a user also uses it to find the tasks to cascade.
CREATE INDEX tasks_user_due_idx
    ON tasks (user_id, due_at, priority DESC, created_at);

-- Deleting a category sets category_id to NULL on its tasks (ON DELETE SET NULL). PostgreSQL
-- looks those tasks up by (category_id, user_id); without this index it scans every task.
-- The report's category filter can use it too.
CREATE INDEX tasks_category_user_idx
    ON tasks (category_id, user_id);

-- The old partial index only covered sessions that hadn't been revoked, so the cleanup job,
-- which deletes all sessions expired for 30 days revoked or not, couldn't use it.
DROP INDEX sessions_active_idx;

CREATE INDEX sessions_expires_at_idx
    ON sessions (expires_at);

-- migrate:down

DROP INDEX sessions_expires_at_idx;

CREATE INDEX sessions_active_idx
    ON sessions (expires_at)
    WHERE revoked_at IS NULL;

DROP INDEX tasks_category_user_idx;

DROP INDEX tasks_user_due_idx;
