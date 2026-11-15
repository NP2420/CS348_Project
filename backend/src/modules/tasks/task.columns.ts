// Columns returned for a task. `t` is the task row, `c` its (optional) category.
// Shared with the report so both return exactly the same task shape.
export const TASK_COLUMNS = `
    t.id,
    t.title,
    t.notes,
    t.priority,
    t.est_minutes  AS "estMinutes",
    t.due_at       AS "dueAt",
    t.status,
    t.completed_at AS "completedAt",
    t.category_id  AS "categoryId",
    c.name         AS "categoryName",
    c.color        AS "categoryColor",
    t.version,
    t.created_at   AS "createdAt",
    t.updated_at   AS "updatedAt"
`;
