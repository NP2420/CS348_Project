-- migrate:up

CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'done');

-- User-defined categories for organizing tasks.
CREATE TABLE categories (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name       text        NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 50),
    color      text        NOT NULL DEFAULT '#6B7280' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
    created_at timestamptz NOT NULL DEFAULT now(),

    -- Supports the category ownership constraint on tasks.
    CONSTRAINT categories_id_user_key UNIQUE (id, user_id)
);

-- Prevent duplicate category names for the same user, ignoring case.
CREATE UNIQUE INDEX categories_user_name_key
    ON categories (user_id, lower(name));

-- Tasks and their associated data.
CREATE TABLE tasks (
    id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category_id  uuid,
    title        text        NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
    notes        text        CHECK (length(notes) <= 2000),
    priority     smallint    NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
    est_minutes  integer     CHECK (est_minutes BETWEEN 1 AND 1440),
    due_at       timestamptz,
    status       task_status NOT NULL DEFAULT 'todo',
    completed_at timestamptz,
    version      integer     NOT NULL DEFAULT 1,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),

    -- Tasks can only reference categories owned by the same user.
    -- Deleting a category leaves its tasks uncategorized.
    CONSTRAINT tasks_category_owner_fkey
        FOREIGN KEY (category_id, user_id)
        REFERENCES categories (id, user_id)
        ON DELETE SET NULL (category_id),

    -- Completed tasks must have a completion timestamp.
    CONSTRAINT tasks_completed_matches_status
        CHECK ((status = 'done') = (completed_at IS NOT NULL))
);

CREATE TRIGGER tasks_set_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- migrate:down

DROP TABLE tasks;
DROP TABLE categories;
DROP TYPE task_status;
